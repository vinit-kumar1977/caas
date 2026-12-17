import nodemailer, { Transporter } from "nodemailer";
import twilio, { Twilio } from "twilio";
import admin from "firebase-admin";
import { createHmac } from "node:crypto";
import {
  EmailPayload,
  InAppPayload,
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
  PushPayload,
  SlackPayload,
  SmsPayload,
  WebhookPayload,
  WhatsappPayload,
} from "../enums/notification.enums.js";

/* ----------------------------- EMAIL (SMTP/SES) ---------------------------- */
export class EmailProvider implements NotificationProvider<EmailPayload> {
  readonly channel = NotificationChannel.EMAIL as const;
  private transporter: Transporter;

  constructor(
    transportOptions: nodemailer.TransportOptions | Record<string, unknown>,
    private defaultFrom: string,
  ) {
    this.transporter = nodemailer.createTransport(transportOptions as any);
  }

  async send(p: EmailPayload): Promise<ProviderResult> {
    if (!p.html && !p.text) throw new NonRetryableNotificationError("Email needs html or text");
    const info = await this.transporter.sendMail({
      from: p.from ?? this.defaultFrom,
      to: p.to,
      cc: p.cc,
      bcc: p.bcc,
      replyTo: p.replyTo,
      subject: p.subject,
      html: p.html,
      text: p.text,
      attachments: p.attachments,
    });
    return { providerMessageId: info.messageId, raw: info };
  }
}

/* --------------------------------- SMS (Twilio) ---------------------------- */
export class SmsProvider implements NotificationProvider<SmsPayload> {
  readonly channel = NotificationChannel.SMS as const;
  constructor(
    private client: Twilio,
    private defaultFrom?: string,
    private messagingServiceSid?: string,
  ) {}

  async send(p: SmsPayload): Promise<ProviderResult> {
    const msg = await this.client.messages.create({
      to: p.to,
      body: p.body,
      ...(this.messagingServiceSid
        ? { messagingServiceSid: this.messagingServiceSid }
        : { from: p.from ?? this.defaultFrom }),
    });
    return { providerMessageId: msg.sid, raw: msg };
  }
}

/* ----------------------------- WHATSAPP (Twilio) --------------------------- */
export class WhatsappProvider implements NotificationProvider<WhatsappPayload> {
  readonly channel = NotificationChannel.WHATSAPP as const;
  constructor(private client: Twilio, private fromNumber: string) {}

  async send(p: WhatsappPayload): Promise<ProviderResult> {
    if (!p.body && !p.templateSid) {
      throw new NonRetryableNotificationError("WhatsApp needs body or templateSid");
    }
    const msg = await this.client.messages.create({
      from: `whatsapp:${this.fromNumber}`,
      to: `whatsapp:${p.to}`,
      ...(p.templateSid
        ? {
            contentSid: p.templateSid,
            contentVariables: JSON.stringify(p.templateVariables ?? {}),
          }
        : { body: p.body }),
      mediaUrl: p.mediaUrl,
    });
    return { providerMessageId: msg.sid, raw: msg };
  }
}

/* ------------------------------ PUSH (Firebase FCM) ------------------------ */
export class PushProvider implements NotificationProvider<PushPayload> {
  readonly channel = NotificationChannel.PUSH as const;
  constructor(private app: admin.app.App) {}

  async send(p: PushPayload): Promise<ProviderResult> {
    const notification = { title: p.title, body: p.body, imageUrl: p.imageUrl };
    const messaging = this.app.messaging();

    if (p.tokens?.length) {
      const res = await messaging.sendEachForMulticast({
        tokens: p.tokens,
        notification,
        data: p.data,
      });
      return {
        providerMessageId: `${res.successCount}/${p.tokens.length} delivered`,
        raw: res, // inspect res.responses to prune invalid tokens
      };
    }
    if (p.topic) {
      const id = await messaging.send({ topic: p.topic, notification, data: p.data });
      return { providerMessageId: id };
    }
    throw new NonRetryableNotificationError("Push needs tokens or topic");
  }
}

/* --------------------------- IN-APP (socket.io realtime) ------------------- */
export type SocketEmitter = (room: string, event: string, data: unknown) => Promise<void> | void;

export class InAppProvider implements NotificationProvider<InAppPayload> {
  readonly channel = NotificationChannel.IN_APP as const;
  /** emit is e.g. (room, ev, data) => io.to(room).emit(ev, data) */
  constructor(private emit: SocketEmitter) {}

  async send(p: InAppPayload): Promise<ProviderResult> {
    await this.emit(`user:${p.userId}`, p.event ?? "notification", {
      title: p.title,
      body: p.body,
      data: p.data,
      createdAt: new Date().toISOString(),
    });
    return {};
  }
}

/* ---------------------------------- SLACK ---------------------------------- */
export class SlackProvider implements NotificationProvider<SlackPayload> {
  readonly channel = NotificationChannel.SLACK as const;
  constructor(private defaultWebhookUrl?: string) {}

  async send(p: SlackPayload): Promise<ProviderResult> {
    const url = p.webhookUrl ?? this.defaultWebhookUrl;
    if (!url) throw new NonRetryableNotificationError("Slack webhook URL missing");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: p.text, blocks: p.blocks }),
    });
    await assertOk(res);
    return {};
  }
}

/* --------------------------------- WEBHOOK --------------------------------- */
export class WebhookProvider implements NotificationProvider<WebhookPayload> {
  readonly channel = NotificationChannel.WEBHOOK as const;

  async send(p: WebhookPayload): Promise<ProviderResult> {
    const body = JSON.stringify(p.body);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...p.headers,
    };
    if (p.secret) {
      headers["X-Signature-256"] = createHmac("sha256", p.secret).update(body).digest("hex");
    }
    const res = await fetch(p.url, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(10_000),
    });
    await assertOk(res);
    return {};
  }
}

/* --------------------------------- helpers --------------------------------- */
async function assertOk(res: Response) {
  if (res.ok) return;
  const text = await res.text().catch(() => "");
  const msg = `HTTP ${res.status}: ${text.slice(0, 200)}`;
  // 4xx (except 408/429) won't succeed on retry
  if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
    throw new NonRetryableNotificationError(msg);
  }
  throw new Error(msg);
}

/** Registers only the providers whose env vars are configured. */
export function createDefaultProviders(emitSocket?: SocketEmitter): NotificationProvider[] {
  const providers: NotificationProvider[] = [];
  const env = process.env;

  if (env.SMTP_HOST) {
    providers.push(
      new EmailProvider(
        {
          host: env.SMTP_HOST,
          port: Number(env.SMTP_PORT ?? 587),
          secure: env.SMTP_SECURE === "true",
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
          pool: true, // connection pooling for throughput
          maxConnections: 5,
        },
        env.EMAIL_FROM ?? "no-reply@example.com",
      ),
    );
  }

  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN) {
    const client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
    providers.push(new SmsProvider(client, env.TWILIO_SMS_FROM, env.TWILIO_MESSAGING_SERVICE_SID));
    if (env.TWILIO_WHATSAPP_FROM) {
      providers.push(new WhatsappProvider(client, env.TWILIO_WHATSAPP_FROM));
    }
  }

  if (env.FIREBASE_SERVICE_ACCOUNT) {
    const app = admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)),
    });
    providers.push(new PushProvider(app));
  }

  if (emitSocket) providers.push(new InAppProvider(emitSocket));
  providers.push(new SlackProvider(env.SLACK_WEBHOOK_URL));
  providers.push(new WebhookProvider());

  return providers;
}