import { describe, expect, it, vi } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import {
  NotificationChannel,
  NotificationRequestPayload,
} from "../../src/features/notifications/enums/notification.enums.js";
import { NotificationProviderRegistry } from "../../src/features/notifications/registries/notification.registries.js";
import { NotificationRepository } from "../../src/features/notifications/repositories/notification.repositories.js";
import { NotificationService } from "../../src/features/notifications/services/notification.services.js";

const identifiers = {
  tenantId: "550e8400-e29b-41d4-a716-446655440000",
  productId: "6ba7b810-9dad-41d1-80b4-00c04fd430c8",
};

function createService() {
  const repository = {
    enqueue: vi.fn().mockResolvedValue({ id: "job-1", duplicate: false }),
    findTemplateContent: vi.fn(),
    upsertTemplate: vi.fn(),
  };
  const service = new NotificationService(
    repository as unknown as NotificationRepository,
    {} as NotificationProviderRegistry,
  );
  return { repository, service };
}

describe("NotificationService template handling", () => {
  it("renders inline email content before enqueueing and escapes HTML variables", async () => {
    const { repository, service } = createService();
    const payload: NotificationRequestPayload = {
      ...identifiers,
      channel: NotificationChannel.EMAIL,
      to: "user@example.com",
      template: {
        subject: "Welcome {{name}}",
        html: "<h1>Hello {{name}}</h1>",
        text: "Hello {{name}}",
      },
      variables: { name: "<Sam>" },
    };

    await service.enqueue(payload);

    expect(repository.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        channel: NotificationChannel.EMAIL,
        subject: "Welcome <Sam>",
        html: "<h1>Hello &lt;Sam&gt;</h1>",
        text: "Hello <Sam>",
      }),
      expect.any(Number),
    );
    const queuedPayload = repository.enqueue.mock.calls[0][0];
    expect(queuedPayload).not.toHaveProperty("template");
    expect(queuedPayload).not.toHaveProperty("variables");
  });

  it("loads stored templates using the tenant, product, channel, and template id", async () => {
    const { repository, service } = createService();
    repository.findTemplateContent.mockResolvedValue({
      subject: "Welcome {{name}}",
      html: "<h1>Hello {{name}}</h1>",
    });

    await service.enqueue({
      ...identifiers,
      channel: NotificationChannel.EMAIL,
      to: "user@example.com",
      templateId: "welcome",
      variables: { name: "Sam" },
    });

    expect(repository.findTemplateContent).toHaveBeenCalledWith({
      ...identifiers,
      channel: NotificationChannel.EMAIL,
      templateId: "welcome",
    });
    expect(repository.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: "Welcome Sam",
        html: "<h1>Hello Sam</h1>",
      }),
      expect.any(Number),
    );
  });

  it("renders inline Slack templates before enqueueing", async () => {
    const { repository, service } = createService();

    await service.enqueue({
      ...identifiers,
      channel: NotificationChannel.SLACK,
      template: "Order {{orderId}} is {{status}}",
      variables: { orderId: 42, status: "ready" },
    });

    expect(repository.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        channel: NotificationChannel.SLACK,
        text: "Order 42 is ready",
      }),
      expect.any(Number),
    );
  });

  it("renders templates for SMS, WhatsApp, push, in-app, and webhook notifications", async () => {
    const { repository, service } = createService();
    const requests: NotificationRequestPayload[] = [
      {
        ...identifiers,
        channel: NotificationChannel.SMS,
        to: "+15551234567",
        template: "Hi {{name}}",
        variables: { name: "Sam" },
      },
      {
        ...identifiers,
        channel: NotificationChannel.WHATSAPP,
        to: "+15551234567",
        template: "Hi {{name}}",
        variables: { name: "Sam" },
      },
      {
        ...identifiers,
        channel: NotificationChannel.PUSH,
        tokens: ["device-token"],
        template: { title: "Hi {{name}}", body: "Order {{orderId}}" },
        variables: { name: "Sam", orderId: 7 },
      },
      {
        ...identifiers,
        userId: "7ba7b810-9dad-41d1-80b4-00c04fd430c8",
        channel: NotificationChannel.IN_APP,
        template: { title: "Hi {{name}}", body: "Order {{orderId}}" },
        variables: { name: "Sam", orderId: 7 },
      },
      {
        ...identifiers,
        channel: NotificationChannel.WEBHOOK,
        url: "https://example.com/hooks",
        template: { greeting: "Hi {{name}}", order: { id: "{{orderId}}" } },
        variables: { name: "Sam", orderId: 7 },
      },
    ];

    for (const request of requests) await service.enqueue(request);

    const resolved = repository.enqueue.mock.calls.map(([payload]) => payload);
    expect(resolved.map((payload) => payload.channel)).toEqual([
      NotificationChannel.SMS,
      NotificationChannel.WHATSAPP,
      NotificationChannel.PUSH,
      NotificationChannel.IN_APP,
      NotificationChannel.WEBHOOK,
    ]);
    expect(resolved[0]).toMatchObject({ body: "Hi Sam" });
    expect(resolved[1]).toMatchObject({ body: "Hi Sam" });
    expect(resolved[2]).toMatchObject({ title: "Hi Sam", body: "Order 7" });
    expect(resolved[3]).toMatchObject({ title: "Hi Sam", body: "Order 7" });
    expect(resolved[4]).toMatchObject({
      body: { greeting: "Hi Sam", order: { id: "7" } },
    });
  });

  it("rejects missing dynamic values before queueing", async () => {
    const { repository, service } = createService();

    await expect(service.enqueue({
      ...identifiers,
      channel: NotificationChannel.SLACK,
      template: "Hello {{name}}",
    })).rejects.toBeInstanceOf(AppError);
    expect(repository.enqueue).not.toHaveBeenCalled();
  });
});
