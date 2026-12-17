import { AppError } from "../../../common/errors/app.errors.js";
import { notificationConfig } from "../../../configs/notification.configs.js";
import {
  BasePayload,
  EmailPayload,
  InAppPayload,
  NotificationChannel,
  NotificationPayload,
  NotificationRequestPayload,
  NotificationResult,
  NotificationTemplateContent,
  NotificationTemplateInput,
  NotificationTemplateValue,
  PushPayload,
  SlackPayload,
  SmsPayload,
  WebhookPayload,
  WhatsappPayload,
} from "../enums/notification.enums.js";
import { NotificationProviderRegistry } from "../registries/notification.registries.js";
import { NotificationRepository } from "../repositories/notification.repositories.js";
import {
  renderTemplateContent,
  renderTemplateString,
} from "../utils/notification-template.utils.js";

type TemplateObject = Record<string, unknown>;

function isTemplateObject(content: unknown): content is TemplateObject {
  return typeof content === "object" && content !== null && !Array.isArray(content);
}

function isNotificationTemplateContent(content: unknown): content is NotificationTemplateContent {
  if (
    content === null
    || typeof content === "string"
    || typeof content === "number"
    || typeof content === "boolean"
  ) {
    return true;
  }
  if (Array.isArray(content)) return content.every(isNotificationTemplateContent);
  return isTemplateObject(content)
    && Object.values(content).every(isNotificationTemplateContent);
}

function readTemplateString(
  content: TemplateObject,
  key: string,
): string | undefined {
  const value = content[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new AppError(`Template field "${key}" must be a string.`, 400, {
      code: "INVALID_NOTIFICATION_TEMPLATE",
    });
  }
  return value;
}

function requireString(value: string | undefined, field: string): string {
  if (!value?.trim()) {
    throw new AppError(`Notification requires ${field}.`, 400, {
      code: "INVALID_NOTIFICATION_TEMPLATE",
    });
  }
  return value;
}

function commonPayload(payload: NotificationRequestPayload): BasePayload {
  return {
    tenantId: payload.tenantId,
    productId: payload.productId,
    ...(payload.userId ? { userId: payload.userId } : {}),
    ...(payload.idempotencyKey ? { idempotencyKey: payload.idempotencyKey } : {}),
    ...(payload.metadata ? { metadata: payload.metadata } : {}),
  };
}

function renderString(
  value: string | undefined,
  variables: Record<string, NotificationTemplateValue>,
  escapeHtml = false,
): string | undefined {
  return value === undefined
    ? undefined
    : renderTemplateString(value, variables, escapeHtml);
}

export interface NotificationServiceOptions {
  preferenceCheck?: (payload: NotificationPayload) => Promise<boolean>;
}

export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly registry: NotificationProviderRegistry,
    private readonly options: NotificationServiceOptions = {},
  ) {}

  /** Persist first. A worker delivers asynchronously. */
  async enqueue(payload: NotificationRequestPayload): Promise<{ id: string; duplicate: boolean }> {
    if (!payload.tenantId || !payload.productId) {
      throw new AppError("tenantId and productId are required for every notification", 400, {
        code: "INVALID_NOTIFICATION",
      });
    }
    const resolvedPayload = await this.resolvePayload(payload);
    return this.notificationRepository.enqueue(
      resolvedPayload,
      notificationConfig.worker.maxAttempts,
    );
  }

  async upsertTemplate(input: NotificationTemplateInput) {
    this.validateStoredTemplate(input.channel, input.content);
    return this.notificationRepository.upsertTemplate(input);
  }

  async setPreference(input: {
    tenantId: string; productId: string; userId: string;
    channel: NotificationPayload["channel"]; enabled: boolean;
  }): Promise<void> {
    await this.notificationRepository.upsertPreference(input);
  }

  /** Immediate send is useful for tests and controlled internal calls. Prefer enqueue in APIs. */
  async sendNow(payload: NotificationRequestPayload): Promise<NotificationResult> {
    const resolvedPayload = await this.resolvePayload(payload);
    if (this.options.preferenceCheck && !(await this.options.preferenceCheck(resolvedPayload))) {
      return { channel: resolvedPayload.channel, success: false, attempts: 0, error: "Skipped by user preference" };
    }
    try {
      const result = await this.registry.send(resolvedPayload);
      return { channel: resolvedPayload.channel, success: true, attempts: 1, providerMessageId: result.providerMessageId };
    } catch (error) {
      return {
        channel: resolvedPayload.channel, success: false, attempts: 1,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  private async resolvePayload(
    payload: NotificationRequestPayload,
  ): Promise<NotificationPayload> {
    if (payload.templateId && payload.template !== undefined) {
      throw new AppError("Use either template or templateId, not both.", 400, {
        code: "INVALID_NOTIFICATION_TEMPLATE",
      });
    }

    let template: unknown = payload.template;
    if (payload.templateId) {
      template = await this.notificationRepository.findTemplateContent({
        tenantId: payload.tenantId,
        productId: payload.productId,
        channel: payload.channel,
        templateId: payload.templateId,
      }) ?? undefined;
      if (template === undefined) {
        throw new AppError("Notification template was not found.", 404, {
          code: "NOTIFICATION_TEMPLATE_NOT_FOUND",
        });
      }
      this.validateStoredTemplate(payload.channel, template);
    } else if (payload.template !== undefined) {
      this.validateInlineTemplate(payload.channel, payload.template);
    }

    const variables = payload.variables ?? {};
    const renderedTemplate = template === undefined
      ? undefined
      : renderTemplateContent(
        template,
        variables,
        payload.channel,
        payload.channel === NotificationChannel.EMAIL && typeof template === "string",
      );
    const base = commonPayload(payload);

    switch (payload.channel) {
      case NotificationChannel.EMAIL:
        return this.resolveEmail(payload, base, renderedTemplate, variables);
      case NotificationChannel.SMS:
        return this.resolveSms(payload, base, renderedTemplate, variables);
      case NotificationChannel.WHATSAPP:
        return this.resolveWhatsapp(payload, base, renderedTemplate, variables);
      case NotificationChannel.PUSH:
        return this.resolvePush(payload, base, renderedTemplate, variables);
      case NotificationChannel.IN_APP:
        return this.resolveInApp(payload, base, renderedTemplate, variables);
      case NotificationChannel.SLACK:
        return this.resolveSlack(payload, base, renderedTemplate, variables);
      case NotificationChannel.WEBHOOK:
        return this.resolveWebhook(payload, base, renderedTemplate, variables);
    }
  }

  private resolveEmail(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.EMAIL }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): EmailPayload {
    const templateObject = isTemplateObject(template) ? template : {};
    const templateSubject = readTemplateString(templateObject, "subject");
    const subject = templateSubject ?? renderString(payload.subject, variables);
    const templateHtml = typeof template === "string"
      ? template
      : readTemplateString(templateObject, "html");
    const html = templateHtml ?? renderString(payload.html, variables, true);
    const templateText = readTemplateString(templateObject, "text");
    const text = templateText ?? renderString(payload.text, variables);

    if (!html && !text) {
      throw new AppError("Email template requires html or text content.", 400, {
        code: "INVALID_NOTIFICATION_TEMPLATE",
      });
    }

    return {
      ...base,
      channel: NotificationChannel.EMAIL,
      to: payload.to,
      ...(payload.cc ? { cc: payload.cc } : {}),
      ...(payload.bcc ? { bcc: payload.bcc } : {}),
      ...(payload.from ? { from: payload.from } : {}),
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
      subject: requireString(subject, "subject"),
      ...(html ? { html } : {}),
      ...(text ? { text } : {}),
    };
  }

  private resolveSms(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.SMS }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): SmsPayload {
    const content = typeof template === "string"
      ? template
      : isTemplateObject(template) ? readTemplateString(template, "body") : undefined;
    const body = content ?? renderString(payload.body, variables);
    return {
      ...base,
      channel: NotificationChannel.SMS,
      to: payload.to,
      body: requireString(body, "body"),
      ...(payload.from ? { from: payload.from } : {}),
    };
  }

  private resolveWhatsapp(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.WHATSAPP }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): WhatsappPayload {
    const content = typeof template === "string"
      ? template
      : isTemplateObject(template) ? readTemplateString(template, "body") : undefined;
    const body = content ?? renderString(payload.body, variables);
    if (!body && !payload.templateSid) {
      throw new AppError("WhatsApp requires body or templateSid.", 400, {
        code: "INVALID_NOTIFICATION_TEMPLATE",
      });
    }
    return {
      ...base,
      channel: NotificationChannel.WHATSAPP,
      to: payload.to,
      ...(body ? { body } : {}),
      ...(payload.templateSid ? { templateSid: payload.templateSid } : {}),
      ...(payload.templateVariables ? { templateVariables: payload.templateVariables } : {}),
      ...(payload.mediaUrl ? { mediaUrl: payload.mediaUrl } : {}),
    };
  }

  private resolvePush(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.PUSH }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): PushPayload {
    const templateObject = isTemplateObject(template) ? template : {};
    const templateBody = typeof template === "string"
      ? template
      : readTemplateString(templateObject, "body");
    return {
      ...base,
      channel: NotificationChannel.PUSH,
      ...(payload.tokens ? { tokens: payload.tokens } : {}),
      ...(payload.topic ? { topic: payload.topic } : {}),
      title: requireString(
        readTemplateString(templateObject, "title") ?? renderString(payload.title, variables),
        "title",
      ),
      body: requireString(templateBody ?? renderString(payload.body, variables), "body"),
      ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}),
      ...(payload.data ? { data: payload.data } : {}),
    };
  }

  private resolveInApp(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.IN_APP }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): InAppPayload {
    const templateObject = isTemplateObject(template) ? template : {};
    const templateBody = typeof template === "string"
      ? template
      : readTemplateString(templateObject, "body");
    return {
      ...base,
      channel: NotificationChannel.IN_APP,
      userId: payload.userId,
      title: requireString(
        readTemplateString(templateObject, "title") ?? renderString(payload.title, variables),
        "title",
      ),
      body: requireString(templateBody ?? renderString(payload.body, variables), "body"),
      ...(payload.event ? { event: renderString(payload.event, variables) } : {}),
      ...(payload.data ? { data: payload.data } : {}),
    };
  }

  private resolveSlack(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.SLACK }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): SlackPayload {
    const content = typeof template === "string"
      ? template
      : isTemplateObject(template) ? readTemplateString(template, "text") : undefined;
    return {
      ...base,
      channel: NotificationChannel.SLACK,
      text: requireString(content ?? renderString(payload.text, variables), "text"),
      ...(payload.blocks ? { blocks: payload.blocks } : {}),
      ...(payload.webhookUrl ? { webhookUrl: payload.webhookUrl } : {}),
    };
  }

  private resolveWebhook(
    payload: Extract<NotificationRequestPayload, { channel: NotificationChannel.WEBHOOK }>,
    base: BasePayload,
    template: unknown,
    variables: Record<string, NotificationTemplateValue>,
  ): WebhookPayload {
    const content = template === undefined
      ? renderTemplateContent(payload.body, variables, NotificationChannel.WEBHOOK)
      : renderTemplateContent(template, variables, NotificationChannel.WEBHOOK);
    if (content === undefined) {
      throw new AppError("Webhook requires a body.", 400, {
        code: "INVALID_NOTIFICATION_TEMPLATE",
      });
    }
    return {
      ...base,
      channel: NotificationChannel.WEBHOOK,
      url: payload.url,
      body: content,
      ...(payload.headers ? { headers: payload.headers } : {}),
      ...(payload.secret ? { secret: payload.secret } : {}),
    };
  }

  private validateInlineTemplate(
    channel: NotificationChannel,
    content: NotificationTemplateContent,
  ): void {
    if (channel === NotificationChannel.EMAIL) {
      if (typeof content !== "string" && !isTemplateObject(content)) {
        throw this.invalidTemplate("Email template must be a string or object.");
      }
      if (isTemplateObject(content)) {
        const html = readTemplateString(content, "html");
        const text = readTemplateString(content, "text");
        if (!html && !text) throw this.invalidTemplate("Email template requires html or text.");
      }
      return;
    }
    if (channel === NotificationChannel.SMS
      || channel === NotificationChannel.WHATSAPP
      || channel === NotificationChannel.SLACK) {
      if (typeof content !== "string" && !isTemplateObject(content)) {
        throw this.invalidTemplate("Template content must be a string.");
      }
      if (isTemplateObject(content)) {
        const field = channel === NotificationChannel.SLACK ? "text" : "body";
        if (!readTemplateString(content, field)) {
          throw this.invalidTemplate(`Template requires ${field}.`);
        }
      }
      return;
    }
    if (channel === NotificationChannel.PUSH || channel === NotificationChannel.IN_APP) {
      if (typeof content !== "string" && !isTemplateObject(content)) {
        throw this.invalidTemplate("Template content must be a string or object.");
      }
      if (isTemplateObject(content)) {
        if (!readTemplateString(content, "title") || !readTemplateString(content, "body")) {
          throw this.invalidTemplate("Template requires title and body.");
        }
      }
      return;
    }
    if (content === null) throw this.invalidTemplate("Webhook template cannot be null.");
  }

  private validateStoredTemplate(
    channel: NotificationChannel,
    content: unknown,
  ): void {
    if (!isNotificationTemplateContent(content)) {
      throw this.invalidTemplate("Stored template content must be JSON.");
    }
    this.validateInlineTemplate(channel, content);
    if (channel === NotificationChannel.EMAIL) {
      if (!isTemplateObject(content)
        || !readTemplateString(content, "subject")
        || (!readTemplateString(content, "html") && !readTemplateString(content, "text"))) {
        throw this.invalidTemplate("Stored email templates require subject and html or text.");
      }
      return;
    }
    if (channel === NotificationChannel.PUSH || channel === NotificationChannel.IN_APP) {
      if (!isTemplateObject(content)
        || !readTemplateString(content, "title")
        || !readTemplateString(content, "body")) {
        throw this.invalidTemplate("Stored push and in-app templates require title and body.");
      }
      return;
    }
    if (channel === NotificationChannel.SMS
      || channel === NotificationChannel.WHATSAPP
      || channel === NotificationChannel.SLACK) {
      if (typeof content !== "string") {
        throw this.invalidTemplate("Stored SMS, WhatsApp, and Slack templates must be strings.");
      }
    }
  }

  private invalidTemplate(message: string): AppError {
    return new AppError(message, 400, { code: "INVALID_NOTIFICATION_TEMPLATE" });
  }
}
