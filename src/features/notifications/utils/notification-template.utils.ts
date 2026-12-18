import { AppError } from "../../../common/errors/app.errors.js";
import {
  NotificationChannel,
  NotificationTemplateValue,
} from "../enums/notification.enums.js";

export function renderTemplateString(
  template: string,
  variables: Record<string, NotificationTemplateValue>,
  escapeHtml = false,
): string {
  return template.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (_match, key: string) => {
    if (!Object.prototype.hasOwnProperty.call(variables, key)) {
      throw new AppError(`Missing template variable: ${key}`, 400, {
        code: "MISSING_TEMPLATE_VARIABLE",
      });
    }
    const value = String(variables[key]);
    return escapeHtml ? escapeHtmlValue(value) : value;
  });
}

export function renderTemplateContent(
  content: unknown,
  variables: Record<string, NotificationTemplateValue>,
  channel: NotificationChannel,
  escapeHtml = false,
): unknown {
  if (typeof content === "string") {
    return renderTemplateString(content, variables, escapeHtml);
  }
  if (Array.isArray(content)) {
    return content.map((item: unknown) => renderTemplateContent(item, variables, channel, escapeHtml));
  }
  if (content !== null && typeof content === "object") {
    return Object.fromEntries(
      Object.entries(content).map(([key, value]) => [
        key,
        renderTemplateContent(
          value,
          variables,
          channel,
          escapeHtml || (channel === NotificationChannel.EMAIL && key === "html"),
        ),
      ]),
    );
  }
  return content;
}

function escapeHtmlValue(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "\"": return "&quot;";
      case "'": return "&#39;";
      default: return character;
    }
  });
}
