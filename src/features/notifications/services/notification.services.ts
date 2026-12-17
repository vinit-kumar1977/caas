import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import {
  DispatchOptions,
  EmailPayload,
  InAppPayload,
  NotificationChannel,
  NotificationPayload,
  NotificationProvider,
  NotificationResult,
  NotificationServiceOptions,
  PushPayload,
  SlackPayload,
  SmsPayload,
  WebhookPayload,
  WhatsappPayload,
} from "../enums/notification.enums.js";
import { createDefaultProviders } from "../providers/notification.providers.js";

/** Distributes Omit across a union so callers don't pass `channel` themselves. */
type WithoutChannel<T> = T extends unknown ? Omit<T, "channel"> : never;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class NotificationService {
  private providers = new Map<NotificationChannel, NotificationProvider>();
  private readonly maxRetries: number;
  private readonly baseDelayMs: number;

  constructor(private readonly options: NotificationServiceOptions = {}) {
    this.maxRetries = options.maxRetries ?? 3;
    this.baseDelayMs = options.baseDelayMs ?? 500;
  }

  /* ------------------------------ provider mgmt ----------------------------- */
  registerProvider(provider: NotificationProvider): this {
    this.providers.set(provider.channel, provider);
    return this;
  }

  hasChannel(channel: NotificationChannel): boolean {
    return this.providers.has(channel);
  }

  /* ------------------------------- core sender ------------------------------ */
  /**
   * Sends on a single channel with preference check, idempotency check and
   * exponential-backoff retry. Never throws for delivery failures — returns a
   * result so callers (and queues) can decide what to do.
   */
  async send(payload: NotificationPayload): Promise<NotificationResult> {
    const { channel } = payload;
    try {
      const provider = this.providers.get(channel);
      if (!provider) throw new Error(`No provider registered for channel "${channel}"`);

      if (this.options.preferenceCheck && !(await this.options.preferenceCheck(payload))) {
        return this.finish(payload, { channel, success: false, attempts: 0, error: "skipped: user preference" });
      }

      if (payload.idempotencyKey && this.options.isDuplicate) {
        if (await this.options.isDuplicate(`${channel}:${payload.idempotencyKey}`)) {
          return this.finish(payload, { channel, success: false, attempts: 0, error: "skipped: duplicate" });
        }
      }

      let attempts = 0;
      let lastError: unknown;
      while (attempts <= this.maxRetries) {
        attempts++;
        try {
          const res = await provider.send(payload);
          return this.finish(payload, {
            channel,
            success: true,
            providerMessageId: res.providerMessageId,
            attempts,
          });
        } catch (err: any) {
          lastError = err;
          if (err?.retryable === false || attempts > this.maxRetries) break;
          // exponential backoff + jitter
          await sleep(this.baseDelayMs * 2 ** (attempts - 1) + Math.random() * 100);
        }
      }
      return this.finish(payload, {
        channel,
        success: false,
        attempts,
        error: lastError instanceof Error ? lastError.message : String(lastError),
      });
    } catch (error) {
      throw handleServiceError(error); // config / programming errors
    }
  }

  /* ---------------------------- multi-channel dispatch ---------------------- */
  /**
   * "all": fire every payload in parallel.
   * "fallback": try in order, stop at first success (e.g. push -> sms -> email).
   */
  async dispatch(
    payloads: NotificationPayload[],
    { strategy = "all" }: DispatchOptions = {},
  ): Promise<NotificationResult[]> {
    try {
      if (strategy === "fallback") {
        const results: NotificationResult[] = [];
        for (const p of payloads) {
          const r = await this.send(p);
          results.push(r);
          if (r.success) break;
        }
        return results;
      }
      const settled = await Promise.allSettled(payloads.map((p) => this.send(p)));
      return settled.map((s, i) =>
        s.status === "fulfilled"
          ? s.value
          : { channel: payloads[i].channel, success: false, attempts: 0, error: String(s.reason) },
      );
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  /** Bulk send with bounded concurrency (protects provider rate limits). */
  async sendBulk(payloads: NotificationPayload[], concurrency = 10): Promise<NotificationResult[]> {
    try {
      const results: NotificationResult[] = new Array(payloads.length);
      let cursor = 0;
      const worker = async () => {
        while (cursor < payloads.length) {
          const i = cursor++;
          results[i] = await this.send(payloads[i]);
        }
      };
      await Promise.all(Array.from({ length: Math.min(concurrency, payloads.length) }, worker));
      return results;
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  /* ------------------------------ channel helpers --------------------------- */
  sendEmail(data: WithoutChannel<EmailPayload>) {
    return this.send({ ...data, channel: NotificationChannel.EMAIL });
  }
  sendSms(data: WithoutChannel<SmsPayload>) {
    return this.send({ ...data, channel: NotificationChannel.SMS });
  }
  sendWhatsapp(data: WithoutChannel<WhatsappPayload>) {
    return this.send({ ...data, channel: NotificationChannel.WHATSAPP });
  }
  sendPush(data: WithoutChannel<PushPayload>) {
    return this.send({ ...data, channel: NotificationChannel.PUSH });
  }
  sendInApp(data: WithoutChannel<InAppPayload>) {
    return this.send({ ...data, channel: NotificationChannel.IN_APP });
  }
  sendSlack(data: WithoutChannel<SlackPayload>) {
    return this.send({ ...data, channel: NotificationChannel.SLACK });
  }
  sendWebhook(data: WithoutChannel<WebhookPayload>) {
    return this.send({ ...data, channel: NotificationChannel.WEBHOOK });
  }

  /* -------------------------------- templating ------------------------------ */
  /** Minimal {{var}} renderer; swap for Handlebars/MJML if you need layouts. */
  static render(template: string, vars: Record<string, string | number>): string {
    return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => String(vars[k] ?? ""));
  }

  /* --------------------------------- internal ------------------------------- */
  private async finish(payload: NotificationPayload, result: NotificationResult) {
    try {
      await this.options.onResult?.(payload, result);
    } catch {
      /* logging/metrics must never break delivery */
    }
    return result;
  }
}

/**
 * Default singleton. Providers are registered from env vars.
 * To enable in-app notifications, call:
 *   notificationService.registerProvider(new InAppProvider((room, ev, data) => io.to(room).emit(ev, data)));
 */
export const notificationService = new NotificationService();
createDefaultProviders().forEach((p) => notificationService.registerProvider(p));