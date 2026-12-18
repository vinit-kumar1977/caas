import envConfigurations from "./env.configs.js";

const str = (value?: string): string | undefined => {
  const result = value?.trim();
  return result ? result : undefined;
};
const num = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
const bool = (value: string | undefined, fallback = false): boolean =>
  value === undefined ? fallback : value.toLowerCase() === "true";

export const notificationConfig = {
  email: {
    host: str(envConfigurations.SMTP_HOST),
    port: num(envConfigurations.SMTP_PORT, 587),
    secure: bool(envConfigurations.SMTP_SECURE, false),
    user: str(envConfigurations.SMTP_USER),
    pass: str(envConfigurations.SMTP_PASS),
    from: str(envConfigurations.SMTP_FROM) ?? "no-reply@example.com",
    maxConnections: num(envConfigurations.SMTP_POOL_MAX_CONNECTIONS, 5),
    maxMessages: num(envConfigurations.SMTP_POOL_MAX_MESSAGES, 100),
  },
  twilio: {
    accountSid: str(envConfigurations.TWILIO_ACCOUNT_SID),
    authToken: str(envConfigurations.TWILIO_AUTH_TOKEN),
    smsFrom: str(envConfigurations.TWILIO_SMS_FROM),
    messagingServiceSid: str(envConfigurations.TWILIO_MESSAGING_SERVICE_SID),
    whatsappFrom: str(envConfigurations.TWILIO_WHATSAPP_FROM),
  },
  firebase: { serviceAccount: str(envConfigurations.FIREBASE_SERVICE_ACCOUNT) },
  slack: { webhookUrl: str(envConfigurations.SLACK_WEBHOOK_URL) },
  worker: {
    concurrency: num(envConfigurations.NOTIFICATION_WORKER_CONCURRENCY, 5),
    pollIntervalMs: num(envConfigurations.NOTIFICATION_POLL_INTERVAL_MS, 2000),
    maxAttempts: num(envConfigurations.NOTIFICATION_MAX_ATTEMPTS, 4),
    baseDelayMs: num(envConfigurations.NOTIFICATION_RETRY_BASE_DELAY_MS, 1000),
    maxDelayMs: num(envConfigurations.NOTIFICATION_RETRY_MAX_DELAY_MS, 300000),
    staleProcessingMs: num(envConfigurations.NOTIFICATION_STALE_PROCESSING_MS, 300000),
  },
  http: { timeoutMs: num(envConfigurations.NOTIFICATION_HTTP_TIMEOUT_MS, 10000) },
} as const;

export function validateNotificationConfig(): void {
  const errors: string[] = [];
  const c = notificationConfig;
  if ((c.email.user && !c.email.pass) || (!c.email.user && c.email.pass)) {
    errors.push("SMTP_USER and SMTP_PASS must be configured together");
  }
  if ((c.twilio.accountSid && !c.twilio.authToken) || (!c.twilio.accountSid && c.twilio.authToken)) {
    errors.push("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be configured together");
  }
  if (c.firebase.serviceAccount) {
    try { JSON.parse(c.firebase.serviceAccount); }
    catch { errors.push("FIREBASE_SERVICE_ACCOUNT must contain valid JSON"); }
  }
  if (errors.length) throw new Error(`Invalid notification configuration:\n${errors.join("\n")}`);
}
