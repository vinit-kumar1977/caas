import {
  InAppPayload,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
} from "../enums/notification.enums.js";

export type SocketEmitter = (room: string, event: string, data: unknown) => Promise<void> | void;

export class InAppProvider implements NotificationProvider<InAppPayload> {
  readonly channel = NotificationChannel.IN_APP;

  constructor(private emit: SocketEmitter) {}

  async send(p: InAppPayload): Promise<ProviderResult> {
    await this.emit(`user:${p.userId}`, p.event ?? "notification", {
      title: p.title, body: p.body, data: p.data, createdAt: new Date().toISOString(),
    });
    return {};
  }
}