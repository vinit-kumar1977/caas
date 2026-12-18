import { notificationConfig as cfg } from "../../../configs/notification.configs.js";
import {
  NonRetryableNotificationError,
  NotificationChannel,
  NotificationProvider,
  ProviderResult,
  SlackPayload,
} from "../enums/notification.enums.js";
import { assertHttpOk } from "./http.provider-utils.js";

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