import { DataSource } from "typeorm";
import { notificationConfig } from "../../../configs/notification.configs.js";
import { NotificationJob } from "../entities/notification-job.entities.js";
import { NotificationPreference } from "../entities/notification-preference.entities.js";
import { NotificationTemplate } from "../entities/notification-template.entities.js";
import {
  NotificationTemplateInput,
  NotificationPayload,
  NotificationStatus,
} from "../enums/notification.enums.js";

export type NotificationJobUpdate = Partial<Pick<
  NotificationJob,
  "status" | "providerMessageId" | "sentAt" | "lockedAt" | "lastError" | "nextAttemptAt"
>>;

export class NotificationRepository {
  constructor(private readonly dataSource: DataSource) {}

  async enqueue(
    payload: NotificationPayload,
    maxAttempts: number,
  ): Promise<{ id: string; duplicate: boolean }> {
    let status = NotificationStatus.PENDING;
    if (payload.userId) {
      const preference = await this.dataSource.getRepository(NotificationPreference).findOne({
        where: {
          tenantId: payload.tenantId,
          productId: payload.productId,
          userId: payload.userId,
          channel: payload.channel,
        },
      });
      if (preference?.enabled === false) status = NotificationStatus.SKIPPED;
    }

    const repository = this.dataSource.getRepository(NotificationJob);
    const job = repository.create({
      tenantId: payload.tenantId,
      productId: payload.productId,
      userId: payload.userId ?? null,
      channel: payload.channel,
      payload: payload as unknown as Record<string, unknown>,
      idempotencyKey: payload.idempotencyKey ?? null,
      status,
      attempts: 0,
      maxAttempts,
      nextAttemptAt: new Date(),
    });

    try {
      const saved = await repository.save(job);
      return { id: saved.id, duplicate: false };
    } catch (error) {
      if (payload.idempotencyKey && this.getErrorCode(error) === "23505") {
        const existing = await repository.findOne({
          where: {
            tenantId: payload.tenantId,
            productId: payload.productId,
            idempotencyKey: payload.idempotencyKey,
          },
          select: { id: true },
        });
        if (existing) return { id: existing.id, duplicate: true };
      }
      throw error;
    }
  }

  async upsertPreference(input: {
    tenantId: string;
    productId: string;
    userId: string;
    channel: NotificationPayload["channel"];
    enabled: boolean;
  }): Promise<void> {
    await this.dataSource.getRepository(NotificationPreference)
      .upsert(input, ["tenantId", "productId", "userId", "channel"]);
  }

  async upsertTemplate(input: NotificationTemplateInput): Promise<{
    id: string;
    tenantId: string;
    productId: string;
    channel: NotificationTemplateInput["channel"];
    templateId: string;
    content: unknown;
  }> {
    const repository = this.dataSource.getRepository(NotificationTemplate);
    await repository.upsert({
      ...input,
      content: JSON.stringify(input.content),
    }, ["tenantId", "productId", "channel", "templateId"]);
    const template = await repository.findOneBy({
      tenantId: input.tenantId,
      productId: input.productId,
      channel: input.channel,
      templateId: input.templateId,
    });
    if (!template) throw new Error("Notification template was not saved");
    return { ...template, content: input.content };
  }

  async findTemplateContent(input: {
    tenantId: string;
    productId: string;
    channel: NotificationPayload["channel"];
    templateId: string;
  }): Promise<unknown | null> {
    const template = await this.dataSource.getRepository(NotificationTemplate).findOneBy(input);
    return template ? JSON.parse(template.content) as unknown : null;
  }

  async claimNextJob(): Promise<NotificationJob | null> {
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

  async updateJob(id: string, updates: NotificationJobUpdate): Promise<void> {
    await this.dataSource.getRepository(NotificationJob).update(id, updates);
  }

  private getErrorCode(error: unknown): string | undefined {
    if (typeof error !== "object" || error === null) return undefined;
    const databaseError = error as {
      code?: unknown;
      driverError?: { code?: unknown };
    };
    if (typeof databaseError.code === "string") return databaseError.code;
    return typeof databaseError.driverError?.code === "string"
      ? databaseError.driverError.code
      : undefined;
  }
}