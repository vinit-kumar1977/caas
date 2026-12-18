import { NotificationChannel, NotificationPayload, NotificationProvider } from "../enums/notification.enums.js";

/** The registry intentionally uses a broad payload type at the runtime boundary. */
export class NotificationProviderRegistry {
  private readonly providers = new Map<NotificationChannel, NotificationProvider<any>>();

  register(provider: NotificationProvider<any>): this {
    if (this.providers.has(provider.channel)) {
      throw new Error(`Duplicate notification provider: ${provider.channel}`);
    }
    this.providers.set(provider.channel, provider);
    return this;
  }

  get(channel: NotificationChannel): NotificationProvider<any> {
    const provider = this.providers.get(channel);
    if (!provider) throw new Error(`Unsupported notification channel: ${channel}`);
    return provider;
  }

  async send(payload: NotificationPayload) {
    return this.get(payload.channel).send(payload);
  }

  channels(): NotificationChannel[] { return [...this.providers.keys()]; }
}
