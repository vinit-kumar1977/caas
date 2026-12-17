export enum NotificationChannel {
  EMAIL = "EMAIL",
  SMS = "SMS",
  WHATSAPP = "WHATSAPP",
  PUSH = "PUSH",
  IN_APP = "IN_APP",
  SLACK = "SLACK",
  WEBHOOK = "WEBHOOK",
}

export enum NotificationStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  RETRY = "RETRY",
  SENT = "SENT",
  FAILED = "FAILED",
  SKIPPED = "SKIPPED",
}

export type NotificationTemplateValue = string | number | boolean;
export type NotificationTemplateContent =
  | NotificationTemplateValue
  | null
  | NotificationTemplateContent[]
  | { [key: string]: NotificationTemplateContent };

export interface BasePayload {
  tenantId: string;
  productId: string;
  userId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
  template?: NotificationTemplateContent;
  templateId?: string;
  variables?: Record<string, NotificationTemplateValue>;
}

export interface EmailPayload extends BasePayload {
  channel: NotificationChannel.EMAIL;
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  from?: string;
  replyTo?: string;
  subject: string;
  text?: string;
  html?: string;
}

export interface SmsPayload extends BasePayload {
  channel: NotificationChannel.SMS;
  to: string;
  body: string;
  from?: string;
}

export interface WhatsappPayload extends BasePayload {
  channel: NotificationChannel.WHATSAPP;
  to: string;
  body?: string;
  templateSid?: string;
  templateVariables?: Record<string, string>;
  mediaUrl?: string[];
}

export interface PushPayload extends BasePayload {
  channel: NotificationChannel.PUSH;
  tokens?: string[];
  topic?: string;
  title: string;
  body: string;
  imageUrl?: string;
  data?: Record<string, string>;
}

export interface InAppPayload extends BasePayload {
  channel: NotificationChannel.IN_APP;
  userId: string;
  title: string;
  body: string;
  event?: string;
  data?: Record<string, unknown>;
}

export interface SlackPayload extends BasePayload {
  channel: NotificationChannel.SLACK;
  text: string;
  blocks?: unknown[];
  webhookUrl?: string;
}

export interface WebhookPayload extends BasePayload {
  channel: NotificationChannel.WEBHOOK;
  url: string;
  body: unknown;
  headers?: Record<string, string>;
  secret?: string;
}

export type NotificationPayload =
  | EmailPayload | SmsPayload | WhatsappPayload | PushPayload
  | InAppPayload | SlackPayload | WebhookPayload;

export type NotificationRequestPayload =
  | (Omit<EmailPayload, "subject" | "html" | "text"> & Partial<Pick<EmailPayload, "subject" | "html" | "text">>)
  | (Omit<SmsPayload, "body"> & Partial<Pick<SmsPayload, "body">>)
  | (Omit<WhatsappPayload, "body"> & Partial<Pick<WhatsappPayload, "body">>)
  | (Omit<PushPayload, "title" | "body"> & Partial<Pick<PushPayload, "title" | "body">>)
  | (Omit<InAppPayload, "title" | "body"> & Partial<Pick<InAppPayload, "title" | "body">>)
  | (Omit<SlackPayload, "text"> & Partial<Pick<SlackPayload, "text">>)
  | (Omit<WebhookPayload, "body"> & Partial<Pick<WebhookPayload, "body">>);

export interface NotificationTemplateInput {
  tenantId: string;
  productId: string;
  channel: NotificationChannel;
  templateId: string;
  content: unknown;
}

export interface ProviderResult {
  providerMessageId?: string;
  raw?: unknown;
}

export interface NotificationProvider<T extends NotificationPayload = NotificationPayload> {
  readonly channel: NotificationChannel;
  send(payload: T): Promise<ProviderResult>;
}

export interface NotificationResult {
  id?: string;
  channel: NotificationChannel;
  success: boolean;
  attempts: number;
  providerMessageId?: string;
  error?: string;
}

export class NonRetryableNotificationError extends Error {
  readonly retryable = false;
  constructor(message: string) {
    super(message);
    this.name = "NonRetryableNotificationError";
  }
}
