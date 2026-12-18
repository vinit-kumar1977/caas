import { describe, expect, it } from "vitest";
import ajv from "../../src/common/middlewares/validations/ajv.validations.js";
import { emailNotificationSchema } from "../../src/features/notifications/validations/notification.validations.js";

const validEmailNotification = {
  tenantId: "550e8400-e29b-41d4-a716-446655440000",
  productId: "6ba7b810-9dad-41d1-80b4-00c04fd430c8",
  to: "user@example.com",
  subject: "Welcome",
  text: "Welcome to our platform",
};

describe("Email notification request validation", () => {
  const validate = ajv.compile(emailNotificationSchema);

  it("accepts a complete email notification", () => {
    expect(validate(validEmailNotification)).toBe(true);
  });

  it("rejects a client-supplied channel because the endpoint selects it", () => {
    expect(validate({
      ...validEmailNotification,
      channel: "EMAIL",
    })).toBe(false);
  });

  it.each([
    ["recipient", { to: undefined }],
    ["subject", { subject: undefined }],
    ["message body", { text: undefined }],
    ["recipient address", { to: "not-an-email" }],
    ["copy recipient address", { cc: ["user@example.com", "invalid-address"] }],
    ["tenant identifier", { tenantId: "not-a-uuid" }],
  ])("rejects an invalid or missing %s", (_field, override) => {
    const payload = { ...validEmailNotification, ...override };
    expect(validate(payload)).toBe(false);
  });

  it("accepts html as an alternative to text", () => {
    const { text: _text, ...payload } = validEmailNotification;
    expect(validate({ ...payload, html: "<p>Welcome</p>" })).toBe(true);
  });

  it("rejects requests without both text and html", () => {
    const { text: _text, ...payload } = validEmailNotification;
    expect(validate(payload)).toBe(false);
  });
});
