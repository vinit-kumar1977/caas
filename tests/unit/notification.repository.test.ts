import { describe, expect, it, vi } from "vitest";
import type { DataSource } from "typeorm";
import { NotificationJob } from "../../src/features/notifications/entities/notification-job.entities.js";
import { NotificationPreference } from "../../src/features/notifications/entities/notification-preference.entities.js";
import { NotificationChannel, NotificationStatus } from "../../src/features/notifications/enums/notification.enums.js";
import { NotificationRepository } from "../../src/features/notifications/repositories/notification.repositories.js";

const payload = {
  tenantId: "550e8400-e29b-41d4-a716-446655440000",
  productId: "6ba7b810-9dad-41d1-80b4-00c04fd430c8",
  userId: "7ba7b810-9dad-41d1-80b4-00c04fd430c8",
  channel: NotificationChannel.EMAIL,
  to: "user@example.com",
  subject: "Welcome",
  text: "Welcome",
} as const;

describe("NotificationRepository", () => {
  it("persists jobs as skipped when the user disabled the channel", async () => {
    const preferenceRepository = {
      findOne: vi.fn().mockResolvedValue({ enabled: false }),
    };
    const jobRepository = {
      create: vi.fn((job: unknown) => job),
      save: vi.fn().mockResolvedValue({ id: "notification-1" }),
    };
    const dataSource = {
      getRepository: vi.fn((entity: unknown) =>
        entity === NotificationPreference ? preferenceRepository : jobRepository,
      ),
    } as unknown as DataSource;
    const repository = new NotificationRepository(dataSource);

    await expect(repository.enqueue(payload, 4)).resolves.toEqual({
      id: "notification-1",
      duplicate: false,
    });
    expect(jobRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      status: NotificationStatus.SKIPPED,
      maxAttempts: 4,
      userId: payload.userId,
    }));
    expect(jobRepository.save).toHaveBeenCalledOnce();
  });

  it("returns an existing job for a duplicate idempotency key", async () => {
    const preferenceRepository = {
      findOne: vi.fn().mockResolvedValue({ enabled: true }),
    };
    const jobRepository = {
      create: vi.fn((job: unknown) => job),
      save: vi.fn().mockRejectedValue({ code: "23505" }),
      findOne: vi.fn().mockResolvedValue({ id: "notification-existing" }),
    };
    const dataSource = {
      getRepository: vi.fn((entity: unknown) => {
        if (entity === NotificationJob) return jobRepository;
        if (entity === NotificationPreference) return preferenceRepository;
        throw new Error("Unexpected repository lookup");
      }),
    } as unknown as DataSource;
    const repository = new NotificationRepository(dataSource);

    await expect(repository.enqueue({
      ...payload,
      idempotencyKey: "welcome:user-1",
    }, 4)).resolves.toEqual({
      id: "notification-existing",
      duplicate: true,
    });
    expect(jobRepository.findOne).toHaveBeenCalledOnce();
  });
});
