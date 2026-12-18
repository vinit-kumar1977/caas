import { describe, expect, it } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import { NotificationChannel } from "../../src/features/notifications/enums/notification.enums.js";
import {
  renderTemplateContent,
  renderTemplateString,
} from "../../src/features/notifications/utils/notification-template.utils.js";

describe("Notification template rendering", () => {
  it("replaces string, number, and boolean values", () => {
    expect(renderTemplateString("Hi {{name}}, count={{count}}, active={{active}}", {
      name: "Sam",
      count: 3,
      active: false,
    })).toBe("Hi Sam, count=3, active=false");
  });

  it("HTML-escapes dynamic email values without changing the template markup", () => {
    expect(renderTemplateContent(
      { subject: "Hi {{name}}", html: "<p>{{name}}</p>", text: "Hi {{name}}" },
      { name: "<Sam & Co>" },
      NotificationChannel.EMAIL,
    )).toEqual({
      subject: "Hi <Sam & Co>",
      html: "<p>&lt;Sam &amp; Co&gt;</p>",
      text: "Hi <Sam & Co>",
    });
  });

  it("rejects template variables that were not supplied", () => {
    expect(() => renderTemplateString("Hi {{name}}", {})).toThrow(AppError);
  });
});
