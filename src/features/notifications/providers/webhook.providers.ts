import { createHmac } from "node:crypto";
import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
  WebhookPayload,
} from "../enums/notification.enums.js";
import { assertHttpOk } from "./http.provider-utils.js";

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