export enum NotificationChannel {
  EMAIL = "email",
  SMS = "sms",
  WHATSAPP = "whatsapp",
  PUSH = "push",
  IN_APP = "in_app",
  SLACK = "slack",
  WEBHOOK = "webhook",
}

interface BasePayload {
  /** Prevents duplicate sends when jobs are retried / replayed */
  idempotencyKey?: string;
  /** Multi-tenant support */
  tenantId?: string;
  userId?: string;
  metadata?: Record<string, unknown>;
}

export interface EmailPayload extends BasePayload {
  channel: NotificationChannel.EMAIL;
  to: string | string[];
  cc?: string[];
  bcc?: string[];
  from?: string;
  replyTo?: string;
  subject: string;
  html?: string;
  text?: string;
  attachments?: { filename: string; content: Buffer | string; contentType?: string }[];
}

export interface SmsPayload extends BasePayload {
  channel: NotificationChannel.SMS;
  to: string; // E.164, e.g. +919876543210
  body: string;
  from?: string;
}

export interface WhatsappPayload extends BasePayload {
  channel: NotificationChannel.WHATSAPP;
  to: string; // E.164
  body?: string;
  /** Approved template (required for business-initiated messages) */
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
  event?: string; // socket event name
  data?: Record<string, unknown>;
}

export interface SlackPayload extends BasePayload {
  channel: NotificationChannel.SLACK;
  text: string;
  webhookUrl?: string;
  blocks?: unknown[];
}

export interface WebhookPayload extends BasePayload {
  channel: NotificationChannel.WEBHOOK;
  url: string;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
  secret?: string; // used for HMAC signature
}

export type NotificationPayload =
  | EmailPayload
  | SmsPayload
  | WhatsappPayload
  | PushPayload
  | InAppPayload
  | SlackPayload
  | WebhookPayload;

export interface ProviderResult {
  providerMessageId?: string;
  raw?: unknown;
}

export interface NotificationResult {
  channel: NotificationChannel;
  success: boolean;
  providerMessageId?: string;
  attempts: number;
  error?: string;
}

export interface NotificationProvider<T extends NotificationPayload = NotificationPayload> {
  readonly channel: T["channel"];
  send(payload: T): Promise<ProviderResult>;
}

/** Throw this from a provider when retrying is pointless (invalid number, 4xx, etc.) */
export class NonRetryableNotificationError extends Error {
  readonly retryable = false;
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "NonRetryableNotificationError";
  }
}

export interface NotificationServiceOptions {
  maxRetries?: number; // default 3
  baseDelayMs?: number; // default 500
  /** Return false to skip a channel (user opt-out, quiet hours, etc.) */
  preferenceCheck?: (payload: NotificationPayload) => Promise<boolean> | boolean;
  /** Return true if this idempotency key was already processed (Redis SETNX etc.) */
  isDuplicate?: (key: string) => Promise<boolean> | boolean;
  /** Hook for logging / metrics / persisting delivery status */
  onResult?: (payload: NotificationPayload, result: NotificationResult) => Promise<void> | void;
}

export interface DispatchOptions {
  /** "all" = send on every channel; "fallback" = try in order until one succeeds */
  strategy?: "all" | "fallback";
}
