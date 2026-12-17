import { DataSource } from "typeorm";
import {
  NotificationPayload, NotificationResult, NotificationStatus,
} from "../enums/notification.enums.js";
import { NotificationProviderRegistry } from "../registries/notification.registries.js";
import { NotificationJob } from "../entities/notification-job.entities.js";
import { NotificationPreference } from "../entities/notification-preference.entities.js";
import { notificationConfig } from "../../../configs/notification.configs.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";

export interface NotificationServiceOptions {
  preferenceCheck?: (payload: NotificationPayload) => Promise<boolean>;
}

export class NotificationService {
  constructor(
    // private readonly dataSource: DataSource,
    private readonly registry: NotificationProviderRegistry,
    private readonly options: NotificationServiceOptions = {},
  ) {}

  /** Persist first. A worker delivers asynchronously. */
  async enqueue(payload: NotificationPayload): Promise<{ id: string; duplicate: boolean }> {
    if (!payload.tenantId || !payload.productId) {
      throw new Error("tenantId and productId are required for every notification");
    }
    const repository = AppDataSource.getRepository(NotificationJob);
    let initialStatus = NotificationStatus.PENDING;
    if (payload.userId) {
      const preference = await AppDataSource.getRepository(NotificationPreference).findOne({
        where: {
          tenantId: payload.tenantId,
          productId: payload.productId,
          userId: payload.userId,
          channel: payload.channel,
        },
      });
      if (preference?.enabled === false) initialStatus = NotificationStatus.SKIPPED;
    }
    const job = repository.create({
      tenantId: payload.tenantId,
      productId: payload.productId,
      userId: payload.userId ?? null,
      channel: payload.channel,
      payload: payload as unknown as Record<string, unknown>,
      idempotencyKey: payload.idempotencyKey ?? null,
      status: initialStatus,
      attempts: 0,
      maxAttempts: notificationConfig.worker.maxAttempts,
      nextAttemptAt: new Date(),
    });

    try {
      const saved = await repository.save(job);
      return { id: saved.id, duplicate: false };
    } catch (error) {
      // PostgreSQL unique violation. Only treat it as a duplicate when a key was supplied.
      const code = (error as { code?: string; driverError?: { code?: string } })?.code
        ?? (error as { driverError?: { code?: string } })?.driverError?.code;
      if (payload.idempotencyKey && code === "23505") {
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

  async setPreference(input: {
    tenantId: string; productId: string; userId: string;
    channel: NotificationPayload["channel"]; enabled: boolean;
  }): Promise<void> {
    const repository = AppDataSource.getRepository(NotificationPreference);
    await repository.upsert(input, ["tenantId", "productId", "userId", "channel"]);
  }

  /** Immediate send is useful for tests and controlled internal calls. Prefer enqueue in APIs. */
  async sendNow(payload: NotificationPayload): Promise<NotificationResult> {
    if (this.options.preferenceCheck && !(await this.options.preferenceCheck(payload))) {
      return { channel: payload.channel, success: false, attempts: 0, error: "Skipped by user preference" };
    }
    try {
      const result = await this.registry.send(payload);
      return { channel: payload.channel, success: true, attempts: 1, providerMessageId: result.providerMessageId };
    } catch (error) {
      return {
        channel: payload.channel, success: false, attempts: 1,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
