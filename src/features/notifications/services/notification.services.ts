import {
  NotificationPayload, NotificationResult,
} from "../enums/notification.enums.js";
import { NotificationProviderRegistry } from "../registries/notification.registries.js";
import { notificationConfig } from "../../../configs/notification.configs.js";
import { NotificationRepository } from "../repositories/notification.repositories.js";

export interface NotificationServiceOptions {
  preferenceCheck?: (payload: NotificationPayload) => Promise<boolean>;
}

export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly registry: NotificationProviderRegistry,
    private readonly options: NotificationServiceOptions = {},
  ) {}

  /** Persist first. A worker delivers asynchronously. */
  async enqueue(payload: NotificationPayload): Promise<{ id: string; duplicate: boolean }> {
    if (!payload.tenantId || !payload.productId) {
      throw new Error("tenantId and productId are required for every notification");
    }
    return this.notificationRepository.enqueue(payload, notificationConfig.worker.maxAttempts);
  }

  async setPreference(input: {
    tenantId: string; productId: string; userId: string;
    channel: NotificationPayload["channel"]; enabled: boolean;
  }): Promise<void> {
    await this.notificationRepository.upsertPreference(input);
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
