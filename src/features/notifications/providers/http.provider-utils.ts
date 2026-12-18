import { NonRetryableNotificationError } from "../enums/notification.enums.js";

export async function assertHttpOk(response: Response): Promise<void> {
  if (response.ok) return;
  const detail = (await response.text().catch(() => "")).slice(0, 300);
  const error = `HTTP ${response.status}: ${detail}`;
  if (response.status >= 400 && response.status < 500 && ![408, 429].includes(response.status)) {
    throw new NonRetryableNotificationError(error);
  }
  throw new Error(error);
}
