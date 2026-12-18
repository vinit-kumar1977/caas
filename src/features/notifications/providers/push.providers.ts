import { App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import {
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
  PushPayload,
} from "../enums/notification.enums.js";

export class PushProvider implements NotificationProvider<PushPayload> {
  readonly channel = NotificationChannel.PUSH;

  constructor(private app: App) {}

  async send(p: PushPayload): Promise<ProviderResult> {
    const messaging = getMessaging(this.app);
    const notification = { title: p.title, body: p.body, ...(p.imageUrl ? { imageUrl: p.imageUrl } : {}) };
    if (p.tokens?.length) {
      const result = await messaging.sendEachForMulticast({ tokens: p.tokens, notification, data: p.data });
      if (result.failureCount === p.tokens.length) throw new Error("All FCM token deliveries failed");
      return { providerMessageId: `${result.successCount}/${p.tokens.length} accepted` };
    }
    if (p.topic) return { providerMessageId: await messaging.send({ topic: p.topic, notification, data: p.data }) };
    throw new NonRetryableNotificationError("Push requires tokens or topic");
  }
}