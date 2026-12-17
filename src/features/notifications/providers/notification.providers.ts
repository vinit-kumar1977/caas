import nodemailer, { Transporter } from "nodemailer";
import twilio, { Twilio } from "twilio";
import { App, cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { createHmac } from "node:crypto";
import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  EmailPayload, InAppPayload, NonRetryableNotificationError,
  NotificationChannel, NotificationPayload, NotificationProvider,
  ProviderResult, PushPayload, SlackPayload, SmsPayload,
  WebhookPayload, WhatsappPayload,
} from "../enums/notification.enums.js";

export type SocketEmitter = (room: string, event: string, data: unknown) => Promise<void> | void;

export class EmailProvider implements NotificationProvider<EmailPayload> {
  readonly channel = NotificationChannel.EMAIL;
  private transporter: Transporter;
  constructor() {
    if (!cfg.email.host) throw new Error("SMTP_HOST is not configured");
    this.transporter = nodemailer.createTransport({
      host: cfg.email.host, port: cfg.email.port, secure: cfg.email.secure,
      ...(cfg.email.user && cfg.email.pass ? { auth: { user: cfg.email.user, pass: cfg.email.pass } } : {}),
      pool: true, maxConnections: cfg.email.maxConnections,
      maxMessages: cfg.email.maxMessages, connectionTimeout: 15000,
      greetingTimeout: 15000, socketTimeout: 30000,
    });
  }
  async send(p: EmailPayload): Promise<ProviderResult> {
    if (!p.html && !p.text) throw new NonRetryableNotificationError("Email requires html or text");
    const info = await this.transporter.sendMail({
      from: p.from ?? cfg.email.from, to: p.to, cc: p.cc, bcc: p.bcc,
      replyTo: p.replyTo, subject: p.subject, html: p.html, text: p.text,
    });
    return { providerMessageId: info.messageId };
  }
  async close(): Promise<void> { this.transporter.close(); }
}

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

export class SlackProvider implements NotificationProvider<SlackPayload> {
  readonly channel = NotificationChannel.SLACK;
  async send(p: SlackPayload): Promise<ProviderResult> {
    const url = p.webhookUrl ?? cfg.slack.webhookUrl;
    if (!url) throw new NonRetryableNotificationError("Slack webhook URL is not configured");
    const response = await fetch(url, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: p.text, blocks: p.blocks }),
      signal: AbortSignal.timeout(cfg.http.timeoutMs),
    });
    await assertHttpOk(response);
    return {};
  }
}

export class WebhookProvider implements NotificationProvider<WebhookPayload> {
  readonly channel = NotificationChannel.WEBHOOK;
  async send(p: WebhookPayload): Promise<ProviderResult> {
    const body = JSON.stringify(p.body);
    const headers: Record<string, string> = { "content-type": "application/json", ...p.headers };
    if (p.secret) headers["X-Signature-256"] = createHmac("sha256", p.secret).update(body).digest("hex");
    const response = await fetch(p.url, {
      method: "POST", headers, body, signal: AbortSignal.timeout(cfg.http.timeoutMs),
    });
    await assertHttpOk(response);
    return {};
  }
}

async function assertHttpOk(response: Response): Promise<void> {
  if (response.ok) return;
  const detail = (await response.text().catch(() => "")).slice(0, 300);
  const error = `HTTP ${response.status}: ${detail}`;
  if (response.status >= 400 && response.status < 500 && ![408, 429].includes(response.status)) {
    throw new NonRetryableNotificationError(error);
  }
  throw new Error(error);
}

class DisabledProvider implements NotificationProvider {
  constructor(readonly channel: NotificationChannel, private reason: string) {}
  async send(_payload: NotificationPayload): Promise<ProviderResult> {
    throw new NonRetryableNotificationError(this.reason);
  }
}

export function createDefaultProviders(emitSocket?: SocketEmitter): NotificationProvider[] {
  const providers: NotificationProvider[] = [];
  providers.push(cfg.email.host ? new EmailProvider() : new DisabledProvider(NotificationChannel.EMAIL, "SMTP_HOST is not configured"));

  const twilioConfigured = !!(cfg.twilio.accountSid && cfg.twilio.authToken);
  const client = twilioConfigured ? twilio(cfg.twilio.accountSid!, cfg.twilio.authToken!) : undefined;
  providers.push(client && (cfg.twilio.smsFrom || cfg.twilio.messagingServiceSid)
    ? new SmsProvider(client) : new DisabledProvider(NotificationChannel.SMS, "Twilio SMS credentials/sender are not configured"));
  providers.push(client && cfg.twilio.whatsappFrom
    ? new WhatsappProvider(client) : new DisabledProvider(NotificationChannel.WHATSAPP, "Twilio WhatsApp credentials/sender are not configured"));

  if (cfg.firebase.serviceAccount) {
    const app = getApps().find((item) => item.name === "notification") ?? initializeApp(
      { credential: cert(JSON.parse(cfg.firebase.serviceAccount)) }, "notification",
    );
    providers.push(new PushProvider(app));
  } else providers.push(new DisabledProvider(NotificationChannel.PUSH, "FIREBASE_SERVICE_ACCOUNT is not configured"));

  providers.push(emitSocket ? new InAppProvider(emitSocket) : new DisabledProvider(NotificationChannel.IN_APP, "Socket.IO emitter is not configured"));
  providers.push(new SlackProvider(), new WebhookProvider());
  return providers;
}
