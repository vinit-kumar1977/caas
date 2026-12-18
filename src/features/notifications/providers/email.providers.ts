import nodemailer, { Transporter } from "nodemailer";
import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  EmailPayload,
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
} from "../enums/notification.enums.js";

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