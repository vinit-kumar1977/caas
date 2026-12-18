import { Twilio } from "twilio";
import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
  SmsPayload,
} from "../enums/notification.enums.js";

export class SmsProvider implements NotificationProvider<SmsPayload> {
  readonly channel = NotificationChannel.SMS;

  constructor(private client: Twilio) {}

  async send(p: SmsPayload): Promise<ProviderResult> {
    const sender = cfg.twilio.messagingServiceSid
      ? { messagingServiceSid: cfg.twilio.messagingServiceSid }
      : { from: p.from ?? cfg.twilio.smsFrom };
    if (!("messagingServiceSid" in sender) && !sender.from) {
      throw new NonRetryableNotificationError("SMS sender is not configured");
    }
    const result = await this.client.messages.create({ to: p.to, body: p.body, ...sender });
    return { providerMessageId: result.sid };
  }
}