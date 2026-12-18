import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SuperUserInvitationRepository } from "../../src/features/platforms/repositories/super-user-invitation.repositoris.js";
import { SuperUserInvitationService } from "../../src/features/platforms/services/super-user-invitation.services.js";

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

describe("SuperUserInvitationService", () => {
  let manager: object;

  beforeEach(() => {
    manager = {};
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager as never),
    );
    mocks.hashPassword.mockResolvedValue("password-hash");
  });

  it("activates a superuser and consumes the invitation", async () => {
    const repository = {
      findInvitationByHash: vi.fn().mockResolvedValue({
        id: "invitation-1",
        userId: "super-user-1",
        expiresAt: new Date(Date.now() + 60_000),
      }),
      findUserById: vi.fn().mockResolvedValue({
        id: "super-user-1",
        status: "pending",
        isPlatformUser: true,
        isSuperUser: true,
      }),
      updatePassword: vi.fn().mockResolvedValue(undefined),
      activateUser: vi.fn().mockResolvedValue(undefined),
      verifyEmail: vi.fn().mockResolvedValue(undefined),
      deleteInvitation: vi.fn().mockResolvedValue(undefined),
    };
    const service = new SuperUserInvitationService(
      repository as unknown as SuperUserInvitationRepository,
    );

    await expect(
      service.accept({
        token: "a".repeat(64),
        password: "password123456",
      }),
    ).resolves.toBeUndefined();

    expect(repository.updatePassword).toHaveBeenCalledWith(
      "super-user-1",
      "password-hash",
      manager,
    );
    expect(repository.activateUser).toHaveBeenCalledWith(
      expect.objectContaining({ id: "super-user-1" }),
      manager,
    );
    expect(repository.deleteInvitation).toHaveBeenCalledWith(
      "invitation-1",
      manager,
    );
  });
});
