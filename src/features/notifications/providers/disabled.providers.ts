import {
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationPayload,
  NotificationProvider,
  ProviderResult,
} from "../enums/notification.enums.js";

export class DisabledProvider implements NotificationProvider {
  constructor(readonly channel: NotificationChannel, private reason: string) {}

  async send(_payload: NotificationPayload): Promise<ProviderResult> {
    throw new NonRetryableNotificationError(this.reason);
  }
}
