import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlatformPermissionRepository } from "../../src/features/platforms/repositories/platform-permission.repositoris.js";
import type { PlatformRoleRepository } from "../../src/features/platforms/repositories/platform-role.services.js";
import { PlatformPermissionService } from "../../src/features/platforms/services/platform-permission.services.js";
import { PlatformRoleService } from "../../src/features/platforms/services/platform-role.services.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

describe("Platform authorization services", () => {
  let manager: object;

  beforeEach(() => {
    manager = {};
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager as never),
    );
  });

  it("replaces role permissions only with active permission ids", async () => {
    const roleRepository = {
      findRoleById: vi.fn().mockResolvedValue({
        id: "role-1",
        isSystem: false,
      }),
      removeRolePermissionsByRoleId: vi.fn().mockResolvedValue(undefined),
      createRolePermission: vi.fn().mockImplementation((data) => data),
      saveRolePermissions: vi.fn().mockImplementation(async (data) => data),
    };
    const permissionRepository = {
      findActivePermissionsByIds: vi.fn().mockResolvedValue([
        { id: "permission-1" },
        { id: "permission-2" },
      ]),
    };
    const service = new PlatformRoleService(
      roleRepository as unknown as PlatformRoleRepository,
      permissionRepository as unknown as PlatformPermissionRepository,
    );

    await expect(
      service.replaceRolePermissions("role-1", [
        "permission-1",
        "permission-2",
      ]),
    ).resolves.toHaveLength(2);

    expect(
      permissionRepository.findActivePermissionsByIds,
    ).toHaveBeenCalledWith(
      ["permission-1", "permission-2"],
      manager,
    );
    expect(
      roleRepository.removeRolePermissionsByRoleId,
    ).toHaveBeenCalledWith("role-1", manager);
    expect(roleRepository.saveRolePermissions).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          roleId: "role-1",
          permissionId: "permission-1",
        }),
        expect.objectContaining({
          roleId: "role-1",
          permissionId: "permission-2",
        }),
      ],
      manager,
    );
  });

  it("blocks deletion of permissions assigned to roles", async () => {
    const repository = {
      findPermissionById: vi.fn().mockResolvedValue({
        id: "permission-1",
        isSystem: false,
      }),
      countRoleMappings: vi.fn().mockResolvedValue(1),
      delete: vi.fn(),
    };
    const service = new PlatformPermissionService(
      repository as unknown as PlatformPermissionRepository,
    );

    await expect(
      service.deletePermission("permission-1"),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: "Platform permission is assigned to one or more roles.",
    });
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it("rejects permission codes that do not match resource.action", async () => {
    const repository = {
      findPermissionByCode: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
    };
    const service = new PlatformPermissionService(
      repository as unknown as PlatformPermissionRepository,
    );

    await expect(
      service.createPermission({
        code: "users.delete",
        name: "Delete users",
        resource: "users",
        action: "create",
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "Permission code must match resource.action.",
    });
    expect(repository.create).not.toHaveBeenCalled();
  });
});
