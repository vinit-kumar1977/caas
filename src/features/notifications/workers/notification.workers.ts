import { DataSource } from "typeorm";
import {
  NonRetryableNotificationError, NotificationPayload, NotificationStatus,
} from "../enums/notification.enums.js";
import { NotificationProviderRegistry } from "../registries/notification.registries.js";
import { notificationConfig } from "../../../configs/notification.configs.js";
import { NotificationJob } from "../entities/notification-job.entities.js";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class NotificationWorker {
  private running = false;
  private stopping = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly registry: NotificationProviderRegistry,
    private readonly concurrency = notificationConfig.worker.concurrency,
  ) {}

  async start(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.stopping = false;
    console.info(`[NotificationWorker] Started with concurrency=${this.concurrency}`);
    const loops = Array.from({ length: this.concurrency }, (_, index) => this.loop(index));
    await Promise.all(loops);
    this.running = false;
  }

  stop(): void { this.stopping = true; }

  private async loop(workerId: number): Promise<void> {
    while (!this.stopping) {
      try {
        const job = await this.claimOne();
        if (!job) {
          await sleep(notificationConfig.worker.pollIntervalMs);
          continue;
        }
        await this.process(job);
      } catch (error) {
        console.error(`[NotificationWorker:${workerId}]`, error instanceof Error ? error.message : String(error));
        await sleep(1000);
      }
    }
  }

  private async claimOne(): Promise<NotificationJob | null> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(NotificationJob);
      const now = new Date();
      const staleBefore = new Date(now.getTime() - notificationConfig.worker.staleProcessingMs);
      const job = await repository.createQueryBuilder("job")
        .setLock("pessimistic_write")
        .setOnLocked("skip_locked")
        .where("(job.status IN (:...statuses) AND (job.nextAttemptAt IS NULL OR job.nextAttemptAt <= :now))", {
          statuses: [NotificationStatus.PENDING, NotificationStatus.RETRY], now,
        })
        .orWhere("(job.status = :processing AND job.lockedAt < :staleBefore)", {
          processing: NotificationStatus.PROCESSING, staleBefore,
        })
        .orderBy("job.createdAt", "ASC")
        .getOne();
      if (!job) return null;
      job.status = NotificationStatus.PROCESSING;
      job.lockedAt = now;
      job.attempts += 1;
      await repository.save(job);
      return job;
    });
  }

  private async process(job: NotificationJob): Promise<void> {
    const payload = job.payload as unknown as NotificationPayload;
    try {
      const result = await this.registry.send(payload);
      await this.dataSource.getRepository(NotificationJob).update(job.id, {
        status: NotificationStatus.SENT,
        providerMessageId: result.providerMessageId ?? null,
        sentAt: new Date(), lockedAt: null, lastError: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const permanent = error instanceof NonRetryableNotificationError;
      const exhausted = job.attempts >= job.maxAttempts;
      if (permanent || exhausted) {
        await this.dataSource.getRepository(NotificationJob).update(job.id, {
          status: NotificationStatus.FAILED, lastError: message, lockedAt: null,
        });
        return;
      }
      const exponential = notificationConfig.worker.baseDelayMs * 2 ** Math.max(0, job.attempts - 1);
      const delay = Math.min(exponential + Math.random() * 1000, notificationConfig.worker.maxDelayMs);
      await this.dataSource.getRepository(NotificationJob).update(job.id, {
        status: NotificationStatus.RETRY,
        nextAttemptAt: new Date(Date.now() + delay),
        lastError: message,
        lockedAt: null,
      });
    }
  }
}
