import { AnySchema } from "ajv";
import { NotificationChannel } from "../enums/notification.enums.js";

const nonEmptyString = { type: "string", minLength: 1, pattern: ".*\\S.*" };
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
const templateVariables = {
  type: "object",
  additionalProperties: {
    anyOf: [
      { type: "string" },
      { type: "number" },
      { type: "boolean" },
    ],
  },
};
const baseProperties = {
  tenantId: { type: "string", format: "uuid" },
  productId: { type: "string", format: "uuid" },
  userId: { type: "string", format: "uuid" },
  idempotencyKey: { type: "string", minLength: 1, maxLength: 255 },
  metadata: { type: "object", additionalProperties: true },
  templateId: { type: "string", minLength: 1, maxLength: 100 },
  variables: templateVariables,
};

function requiredProperty(property: string) {
  return {
    properties: { [property]: {} },
    required: [property],
  };
}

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

const inlineEmailTemplate = {
  oneOf: [
    nonEmptyString,
    {
      type: "object",
      additionalProperties: false,
      properties: {
        subject: nonEmptyString,
        html: nonEmptyString,
        text: nonEmptyString,
      },
    },
  ],
};

export const emailNotificationSchema = notificationSchema(
  {
    to: emailRecipients,
    cc: emailRecipients,
    bcc: emailRecipients,
    from: emailAddress,
    replyTo: emailAddress,
    subject: { type: "string", minLength: 1, maxLength: 998, pattern: ".*\\S.*" },
    text: nonEmptyString,
    html: nonEmptyString,
    template: inlineEmailTemplate,
  },
  ["to"],
  {
    anyOf: [
      requiredProperty("template"),
      requiredProperty("templateId"),
      { properties: { subject: {}, html: {} }, required: ["subject", "html"] },
      { properties: { subject: {}, text: {} }, required: ["subject", "text"] },
    ],
  },
);

export const smsNotificationSchema = notificationSchema(
  {
    to: nonEmptyString,
    body: nonEmptyString,
    from: nonEmptyString,
    template: nonEmptyString,
  },
  ["to"],
  {
    anyOf: [
      requiredProperty("body"),
      requiredProperty("template"),
      requiredProperty("templateId"),
    ],
  },
);

export const whatsappNotificationSchema = notificationSchema(
  {
    to: nonEmptyString,
    body: nonEmptyString,
    template: nonEmptyString,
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
      requiredProperty("body"),
      requiredProperty("template"),
      requiredProperty("templateId"),
      requiredProperty("templateSid"),
    ],
  },
);

export const pushNotificationSchema = notificationSchema(
  {
    tokens: { type: "array", minItems: 1, items: nonEmptyString },
    topic: nonEmptyString,
    title: nonEmptyString,
    body: nonEmptyString,
    template: {
      oneOf: [
        nonEmptyString,
        {
          type: "object",
          additionalProperties: false,
          properties: { title: nonEmptyString, body: nonEmptyString },
        },
      ],
    },
    imageUrl: { type: "string", format: "uri" },
    data: { type: "object", additionalProperties: { type: "string" } },
  },
  [],
  {
    allOf: [
      {
        anyOf: [
          requiredProperty("tokens"),
          requiredProperty("topic"),
        ],
      },
      {
        anyOf: [
          requiredProperty("body"),
          requiredProperty("template"),
          requiredProperty("templateId"),
        ],
      },
    ],
  },
);

export const inAppNotificationSchema = notificationSchema(
  {
    userId: { type: "string", format: "uuid" },
    title: nonEmptyString,
    body: nonEmptyString,
    template: {
      oneOf: [
        nonEmptyString,
        {
          type: "object",
          additionalProperties: false,
          properties: { title: nonEmptyString, body: nonEmptyString },
        },
      ],
    },
    event: nonEmptyString,
    data: { type: "object", additionalProperties: true },
  },
  ["userId"],
  {
    anyOf: [
      requiredProperty("body"),
      requiredProperty("template"),
      requiredProperty("templateId"),
    ],
  },
);

export const slackNotificationSchema = notificationSchema(
  {
    text: nonEmptyString,
    template: nonEmptyString,
    blocks: { type: "array", items: {} },
    webhookUrl: { type: "string", format: "uri" },
  },
  [],
  {
    anyOf: [
      requiredProperty("text"),
      requiredProperty("template"),
      requiredProperty("templateId"),
    ],
  },
);

export const webhookNotificationSchema = notificationSchema(
  {
    url: { type: "string", format: "uri" },
    body: {},
    template: {},
    headers: {
      type: "object",
      additionalProperties: { type: "string" },
    },
    secret: nonEmptyString,
  },
  ["url"],
  {
    anyOf: [
      requiredProperty("body"),
      requiredProperty("template"),
      requiredProperty("templateId"),
    ],
  },
);

export const notificationTemplateSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  required: ["tenantId", "productId", "channel", "templateId", "content"],
  properties: {
    tenantId: baseProperties.tenantId,
    productId: baseProperties.productId,
    channel: { type: "string", enum: Object.values(NotificationChannel) },
    templateId: baseProperties.templateId,
    content: {},
  },
};
