import twilio from "twilio";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  NotificationChannel,
  NotificationProvider,
} from "../enums/notification.enums.js";
import { DisabledProvider } from "./disabled.providers.js";
import { EmailProvider } from "./email.providers.js";
import { InAppProvider, type SocketEmitter } from "./in-app.providers.js";
import { PushProvider } from "./push.providers.js";
import { SlackProvider } from "./slack.providers.js";
import { SmsProvider } from "./sms.providers.js";
import { WebhookProvider } from "./webhook.providers.js";
import { WhatsappProvider } from "./whatsapp.providers.js";

export type { SocketEmitter } from "./in-app.providers.js";
export {
  DisabledProvider,
  EmailProvider,
  InAppProvider,
  PushProvider,
  SlackProvider,
  SmsProvider,
  WebhookProvider,
  WhatsappProvider,
};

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
