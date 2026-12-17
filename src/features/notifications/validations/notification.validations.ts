import { AnySchema } from "ajv";

const nonEmptyString = { type: "string", minLength: 1 };
const emailAddress = {
  type: "string",
  format: "email",
  maxLength: 254,
};
const emailRecipients = {
  oneOf: [
    emailAddress,
    {
      type: "array",
      minItems: 1,
      maxItems: 100,
      items: emailAddress,
    },
  ],
};
const baseProperties = {
  tenantId: { type: "string", format: "uuid" },
  productId: { type: "string", format: "uuid" },
  userId: { type: "string", format: "uuid" },
  idempotencyKey: { type: "string", minLength: 1, maxLength: 255 },
  metadata: { type: "object", additionalProperties: true },
};

function notificationSchema(
  properties: Record<string, unknown>,
  required: string[],
  constraints: Record<string, unknown> = {},
): AnySchema {
  return {
    type: "object",
    additionalProperties: false,
    required: ["tenantId", "productId", ...required],
    properties: { ...baseProperties, ...properties },
    ...constraints,
  };
}

export const emailNotificationSchema = notificationSchema(
  {
    to: emailRecipients,
    cc: emailRecipients,
    bcc: emailRecipients,
    from: emailAddress,
    replyTo: emailAddress,
    subject: { type: "string", minLength: 1, maxLength: 998, pattern: ".*\\S.*" },
    text: { type: "string", minLength: 1, pattern: ".*\\S.*" },
    html: { type: "string", minLength: 1, pattern: ".*\\S.*" },
    template: { type: "string", minLength: 1, maxLength: 200 },
    variables: {
      type: "object",
      additionalProperties: {
        anyOf: [
          { type: "string" },
          { type: "number" },
          { type: "boolean" },
        ],
      },
    },
  },
  ["to", "subject"],
  {
    anyOf: [
      { properties: { html: {} }, required: ["html"] },
      { properties: { text: {} }, required: ["text"] },
    ],
  },
);

export const smsNotificationSchema = notificationSchema(
  {
    to: nonEmptyString,
    body: nonEmptyString,
    from: nonEmptyString,
  },
  ["to", "body"],
);

export const whatsappNotificationSchema = notificationSchema(
  {
    to: nonEmptyString,
    body: nonEmptyString,
    templateSid: nonEmptyString,
    templateVariables: {
      type: "object",
      additionalProperties: { type: "string" },
    },
    mediaUrl: { type: "array", items: { type: "string", format: "uri" } },
  },
  ["to"],
  {
    anyOf: [
      { properties: { body: {} }, required: ["body"] },
      { properties: { templateSid: {} }, required: ["templateSid"] },
    ],
  },
);

export const pushNotificationSchema = notificationSchema(
  {
    tokens: { type: "array", minItems: 1, items: nonEmptyString },
    topic: nonEmptyString,
    title: nonEmptyString,
    body: nonEmptyString,
    imageUrl: { type: "string", format: "uri" },
    data: { type: "object", additionalProperties: { type: "string" } },
  },
  ["title", "body"],
  {
    anyOf: [
      { properties: { tokens: {} }, required: ["tokens"] },
      { properties: { topic: {} }, required: ["topic"] },
    ],
  },
);

export const inAppNotificationSchema = notificationSchema(
  {
    userId: { type: "string", format: "uuid" },
    title: nonEmptyString,
    body: nonEmptyString,
    event: nonEmptyString,
    data: { type: "object", additionalProperties: true },
  },
  ["userId", "title", "body"],
);

export const slackNotificationSchema = notificationSchema(
  {
    text: nonEmptyString,
    blocks: { type: "array", items: {} },
    webhookUrl: { type: "string", format: "uri" },
  },
  ["text"],
);

export const webhookNotificationSchema = notificationSchema(
  {
    url: { type: "string", format: "uri" },
    body: {},
    headers: {
      type: "object",
      additionalProperties: { type: "string" },
    },
    secret: nonEmptyString,
  },
  ["url", "body"],
);