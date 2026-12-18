import { Twilio } from "twilio";
import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
  WhatsappPayload,
} from "../enums/notification.enums.js";

export class WhatsappProvider implements NotificationProvider<WhatsappPayload> {
  readonly channel = NotificationChannel.WHATSAPP;

  constructor(private client: Twilio) {}

  async send(p: WhatsappPayload): Promise<ProviderResult> {
    if (!cfg.twilio.whatsappFrom) throw new NonRetryableNotificationError("WhatsApp sender is not configured");
    if (!p.body && !p.templateSid) throw new NonRetryableNotificationError("WhatsApp requires body or templateSid");
    const result = await this.client.messages.create({
      from: `whatsapp:${cfg.twilio.whatsappFrom}`, to: `whatsapp:${p.to}`,
      ...(p.templateSid ? { contentSid: p.templateSid, contentVariables: JSON.stringify(p.templateVariables ?? {}) } : { body: p.body }),
      mediaUrl: p.mediaUrl,
    });
    return { providerMessageId: result.sid };
  }
}