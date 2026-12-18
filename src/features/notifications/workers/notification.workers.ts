import {
  NonRetryableNotificationError, NotificationPayload, NotificationStatus,
} from "../enums/notification.enums.js";
import { NotificationProviderRegistry } from "../registries/notification.registries.js";
import { notificationConfig } from "../../../configs/notification.configs.js";
import { NotificationJob } from "../entities/notification-job.entities.js";
import { NotificationRepository } from "../repositories/notification.repositories.js";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class NotificationWorker {
  private running = false;
  private stopping = false;

  constructor(
    private readonly notificationRepository: NotificationRepository,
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

  async processNext(): Promise<boolean> {
    const job = await this.notificationRepository.claimNextJob();
    if (!job) return false;
    await this.process(job);
    return true;
  }

  private async loop(workerId: number): Promise<void> {
    while (!this.stopping) {
      try {
        const processed = await this.processNext();
        if (!processed) {
          await sleep(notificationConfig.worker.pollIntervalMs);
          continue;
        }
      } catch (error) {
        console.error(`[NotificationWorker:${workerId}]`, error instanceof Error ? error.message : String(error));
        await sleep(1000);
      }
    }
  }

  private async process(job: NotificationJob): Promise<void> {
    const payload = job.payload as unknown as NotificationPayload;
    try {
      const result = await this.registry.send(payload);
      await this.notificationRepository.updateJob(job.id, {
        status: NotificationStatus.SENT,
        providerMessageId: result.providerMessageId ?? null,
        sentAt: new Date(), lockedAt: null, lastError: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const permanent = error instanceof NonRetryableNotificationError;
      const exhausted = job.attempts >= job.maxAttempts;
      if (permanent || exhausted) {
        await this.notificationRepository.updateJob(job.id, {
          status: NotificationStatus.FAILED, lastError: message, lockedAt: null,
        });
        return;
      }
      const exponential = notificationConfig.worker.baseDelayMs * 2 ** Math.max(0, job.attempts - 1);
      const delay = Math.min(exponential + Math.random() * 1000, notificationConfig.worker.maxDelayMs);
      await this.notificationRepository.updateJob(job.id, {
        status: NotificationStatus.RETRY,
        nextAttemptAt: new Date(Date.now() + delay),
        lastError: message,
        lockedAt: null,
      });
    }
  }
}
