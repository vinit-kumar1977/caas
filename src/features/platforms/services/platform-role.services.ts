import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { PlatformRole } from "../entities/platform-role.entities.js";
import { PlatformRolePermission } from "../entities/platform-role-permission.entities.js";
import { PlatformRoleStatus } from "../enums/platform.enums.js";
import {
  platformRoleRepository,
  PlatformRoleRepository,
} from "../repositories/platform-role.services.js";
import {
  platformPermissionRepository,
  PlatformPermissionRepository,
} from "../repositories/platform-permission.repositoris.js";
import {
  ICreatePlatformRole,
  IUpdatePlatformRole,
} from "../validations/pltform-role.validations.js";

export interface PlatformRoleDetail {
  role: PlatformRole;
  permissions: PlatformRolePermission[];
}

export class PlatformRoleService {
  constructor(
    private readonly repo: PlatformRoleRepository = platformRoleRepository,
    private readonly permissionRepo: PlatformPermissionRepository =
      platformPermissionRepository,
  ) {}

  async createRole(data: ICreatePlatformRole): Promise<PlatformRole> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const existing = await this.repo.findRoleByCode(data.code, manager);
        if (existing) throw new AppError("Platform role code already exists.", 409);
        if (data.status) {
          validateEnum(data.status, PlatformRoleStatus, "status");
        }

        const role = this.repo.create(
          {
            code: data.code.trim(),
            name: data.name.trim(),
            description: data.description ?? null,
            status: data.status,
            isSystem: data.isSystem ?? false,
          },
          manager,
        );
        return this.repo.save(role, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllRoles(query: FullQueryInterface) {
    try {
      return this.repo.findAllRoles(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getRoleById(id: string): Promise<PlatformRoleDetail> {
    try {
      const role = await this.repo.findRoleById(id);
      if (!role) throw new AppError("Platform role not found.", 404);
      const permissions = await this.repo.findRolePermissionsByRoleId(id);
      return { role, permissions };
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async updateRole(
    id: string,
    data: IUpdatePlatformRole,
  ): Promise<PlatformRole> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const role = await this.repo.findRoleById(id, manager);
        if (!role) throw new AppError("Platform role not found.", 404);
        if (role.isSystem) {
          throw new AppError("System platform roles cannot be modified.", 403);
        }
        if (data.status) {
          validateEnum(data.status, PlatformRoleStatus, "status");
        }

        if (data.name !== undefined) role.name = data.name.trim();
        if (data.description !== undefined) role.description = data.description;
        if (data.status !== undefined) role.status = data.status;
        return this.repo.save(role, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async deleteRole(id: string): Promise<void> {
    try {
      await AppDataSource.transaction(async (manager: EntityManager) => {
        const role = await this.repo.findRoleById(id, manager);
        if (!role) throw new AppError("Platform role not found.", 404);
        if (role.isSystem) {
          throw new AppError("System platform roles cannot be deleted.", 403);
        }
        await this.repo.removeRolePermissionsByRoleId(id, manager);
        await this.repo.delete(id, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async replaceRolePermissions(
    roleId: string,
    permissionIds: string[],
  ): Promise<PlatformRolePermission[]> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const role = await this.repo.findRoleById(roleId, manager);
        if (!role) throw new AppError("Platform role not found.", 404);
        if (role.isSystem) {
          throw new AppError(
            "Permissions for system platform roles cannot be modified.",
            403,
          );
        }

        const uniqueIds = [...new Set(permissionIds)];
        const permissions = await this.permissionRepo.findActivePermissionsByIds(
          uniqueIds,
          manager,
        );
        if (permissions.length !== uniqueIds.length) {
          throw new AppError(
            "One or more platform permissions are invalid or inactive.",
            409,
          );
        }

        await this.repo.removeRolePermissionsByRoleId(roleId, manager);
        if (permissions.length === 0) return [];

        const rolePermissions = permissions.map((permission) =>
          this.repo.createRolePermission(
            {
              roleId,
              permissionId: permission.id,
              role,
              permission,
            },
            manager,
          ),
        );
        return this.repo.saveRolePermissions(rolePermissions, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const platformRoleService = new PlatformRoleService();