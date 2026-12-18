import { beforeEach, describe, expect, it, vi } from "vitest";
import envConfigurations from "../../src/configs/env.configs.js";
import type { SuperUserBootstrapRepository } from "../../src/features/platforms/repositories/super-user-bootstrap.repositoris.js";
import { SuperUserBootstrapService } from "../../src/features/platforms/services/super-user-bootstrap.services.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  hashPassword: vi.fn(),
  enqueue: vi.fn(),
  processNext: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

vi.mock("../../src/common/utils/password.utils.js", () => ({
  hashPassword: mocks.hashPassword,
}));

describe("SuperUserBootstrapService", () => {
  let manager: object;

  beforeEach(() => {
    manager = {};
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager as never),
    );
    mocks.hashPassword.mockResolvedValue("placeholder-password-hash");
    mocks.enqueue.mockResolvedValue({ id: "notification-job-1", duplicate: false });
    mocks.processNext.mockResolvedValue(true);
    envConfigurations.BOOTSTRAP_SUPER_USER_ENABLED = "true";
    envConfigurations.BOOTSTRAP_SUPER_USER_EMAIL =
      "superuser@example.com";
    envConfigurations.BOOTSTRAP_SUPER_USER_NAME = "First Superuser";
    envConfigurations.BOOTSTRAP_SUPER_USER_INVITE_URL =
      "http://localhost:3000/setup?token=";
  });

  it("creates the first superuser and sends one invitation", async () => {
    const repository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      findPermissionByCode: vi.fn().mockResolvedValue(null),
      createPermission: vi.fn().mockImplementation((data) => ({
        ...data,
        id: `permission-${data.resource}-${data.action}`,
      })),
      savePermission: vi.fn().mockImplementation(async (permission) => permission),
      findRoleByCode: vi.fn().mockResolvedValue(null),
      createRole: vi.fn().mockImplementation((data) => ({
        ...data,
        id: "role-super-user",
      })),
      saveRole: vi.fn().mockImplementation(async (role) => role),
      findActivePermissions: vi.fn().mockResolvedValue([
        { id: "permission-1" },
        { id: "permission-2" },
      ]),
      findRolePermissionIds: vi.fn().mockResolvedValue([]),
      createRolePermission: vi.fn().mockImplementation((role, permission) => ({
        roleId: role.id,
        permissionId: permission.id,
      })),
      saveRolePermissions: vi.fn().mockImplementation(async (mappings) => mappings),
      assignRoleToUser: vi.fn().mockResolvedValue(undefined),
      createUser: vi.fn().mockImplementation((data) => data),
      saveUser: vi.fn().mockImplementation(async (user) => ({
        ...user,
        id: "super-user-1",
      })),
      savePasswordCredential: vi.fn().mockResolvedValue(undefined),
      saveEmail: vi.fn().mockResolvedValue(undefined),
      saveInvitation: vi.fn().mockResolvedValue({
        id: "invitation-1",
      }),
      deleteInvitationsByUserId: vi.fn().mockResolvedValue(undefined),
      deleteInvitation: vi.fn(),
    };
    const service = new SuperUserBootstrapService(
      repository as unknown as SuperUserBootstrapRepository,
    );

    await expect(service.run({
      enqueue: mocks.enqueue,
      processNext: mocks.processNext,
    })).resolves.toEqual({
      created: true,
      invitationSent: true,
    });

    expect(repository.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "superuser@example.com",
        status: "pending",
        isPlatformUser: true,
        isSuperUser: true,
      }),
      manager,
    );
    expect(repository.createRole).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "super_user",
        isSystem: true,
      }),
      manager,
    );
    expect(repository.createPermission).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "platform_users.create",
        resource: "platform_users",
        action: "create",
        status: "active",
        isSystem: true,
      }),
      manager,
    );
    expect(repository.saveRolePermissions).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          roleId: "role-super-user",
          permissionId: "permission-1",
        }),
        expect.objectContaining({
          roleId: "role-super-user",
          permissionId: "permission-2",
        }),
      ],
      manager,
    );
    expect(repository.assignRoleToUser).toHaveBeenCalledWith(
      "super-user-1",
      "role-super-user",
      manager,
    );
    expect(mocks.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "superuser@example.com",
        subject: "Set your CAAS superuser password",
        text: expect.stringContaining("http://localhost:3000/setup?token="),
      }),
    );
    expect(mocks.processNext).toHaveBeenCalledOnce();
  });

  it("replaces an existing pending invitation with a fresh token", async () => {
    const repository = {
      findByEmail: vi.fn().mockResolvedValue({
        id: "super-user-1",
        email: "superuser@example.com",
        status: "pending",
        isPlatformUser: true,
        isSuperUser: true,
      }),
      findRoleByCode: vi.fn().mockResolvedValue({
        id: "role-super-user",
      }),
      findPermissionByCode: vi.fn().mockResolvedValue({
        id: "existing-permission",
      }),
      findActivePermissions: vi.fn().mockResolvedValue([]),
      findRolePermissionIds: vi.fn().mockResolvedValue([]),
      assignRoleToUser: vi.fn().mockResolvedValue(undefined),
      deleteInvitationsByUserId: vi.fn().mockResolvedValue(undefined),
      saveInvitation: vi.fn().mockResolvedValue({
        id: "new-invitation",
      }),
      deleteInvitation: vi.fn(),
    };
    const service = new SuperUserBootstrapService(
      repository as unknown as SuperUserBootstrapRepository,
    );

    await expect(service.run({
      enqueue: mocks.enqueue,
      processNext: mocks.processNext,
    })).resolves.toEqual({
      created: false,
      invitationSent: true,
    });

    expect(repository.deleteInvitationsByUserId).toHaveBeenCalledWith(
      "super-user-1",
      manager,
    );
    expect(repository.saveInvitation).toHaveBeenCalledWith(
      expect.objectContaining({ id: "super-user-1" }),
      expect.any(String),
      expect.any(Date),
      manager,
    );
  });
});
