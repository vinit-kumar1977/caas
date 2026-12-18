import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlatformUserRepository } from "../../src/features/platforms/repositories/platform-user.repositoris.js";
import { PlatformUserService } from "../../src/features/platforms/services/platform-user.services.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  hashPassword: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

vi.mock("../../src/common/utils/password.utils.js", () => ({
  hashPassword: mocks.hashPassword,
}));

describe("PlatformUserService", () => {
  let manager: object;

  beforeEach(() => {
    manager = {};
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager as never),
    );
    mocks.hashPassword.mockResolvedValue("hashed-password");
  });

  it("creates a platform user and preserves the superuser option", async () => {
    const repository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation((data) => data),
      save: vi.fn().mockImplementation(async (user) => ({
        ...user,
        id: "platform-user-1",
      })),
      savePasswordCredential: vi.fn().mockResolvedValue(undefined),
      saveEmail: vi.fn().mockResolvedValue(undefined),
    };
    const service = new PlatformUserService(
      repository as unknown as PlatformUserRepository,
    );

    await expect(
      service.create({
        email: "platform@example.com",
        name: "Platform User",
        password: "password123456",
        isSuperUser: true,
      }),
    ).resolves.toMatchObject({
      id: "platform-user-1",
      isPlatformUser: true,
      isSuperUser: true,
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "platform@example.com",
        isPlatformUser: true,
        isSuperUser: true,
      }),
      manager,
    );
    expect(repository.savePasswordCredential).toHaveBeenCalledWith(
      expect.objectContaining({ id: "platform-user-1" }),
      "hashed-password",
      manager,
    );
  });
});
