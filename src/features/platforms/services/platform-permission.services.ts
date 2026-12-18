import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { PlatformPermission } from "../entities/platform-permission.entities.js";
import { PlatformPermissionStatus } from "../enums/platform.enums.js";
import {
  platformPermissionRepository,
  PlatformPermissionRepository,
} from "../repositories/platform-permission.repositoris.js";
import {
  ICreatePlatformPermission,
  IUpdatePlatformPermission,
} from "../validations/platform-permission.validations.js";

export class PlatformPermissionService {
  constructor(
    private readonly repo: PlatformPermissionRepository =
      platformPermissionRepository,
  ) {}

  async createPermission(
    data: ICreatePlatformPermission,
  ): Promise<PlatformPermission> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const code = data.code.trim();
        const resource = data.resource.trim();
        const action = data.action.trim();
        if (code !== `${resource}.${action}`) {
          throw new AppError(
            "Permission code must match resource.action.",
            400,
          );
        }
        const existing = await this.repo.findPermissionByCode(code, manager);
        if (existing) {
          throw new AppError("Platform permission code already exists.", 409);
        }
        if (data.status) {
          validateEnum(data.status, PlatformPermissionStatus, "status");
        }

        const permission = this.repo.create(
          {
            code,
            name: data.name.trim(),
            resource,
            action,
            description: data.description ?? null,
            status: data.status,
            isSystem: data.isSystem ?? false,
          },
          manager,
        );
        return this.repo.save(permission, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllPermissions(query: FullQueryInterface) {
    try {
      return this.repo.findAllPermissions(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getPermissionById(id: string): Promise<PlatformPermission> {
    try {
      const permission = await this.repo.findPermissionById(id);
      if (!permission) {
        throw new AppError("Platform permission not found.", 404);
      }
      return permission;
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async updatePermission(
    id: string,
    data: IUpdatePlatformPermission,
  ): Promise<PlatformPermission> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const permission = await this.repo.findPermissionById(id, manager);
        if (!permission) {
          throw new AppError("Platform permission not found.", 404);
        }
        if (permission.isSystem) {
          throw new AppError(
            "System platform permissions cannot be modified.",
            403,
          );
        }
        if (data.status) {
          validateEnum(data.status, PlatformPermissionStatus, "status");
        }

        if (data.name !== undefined) permission.name = data.name.trim();
        if (data.description !== undefined) {
          permission.description = data.description;
        }
        if (data.status !== undefined) permission.status = data.status;
        return this.repo.save(permission, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async deletePermission(id: string): Promise<void> {
    try {
      await AppDataSource.transaction(async (manager: EntityManager) => {
        const permission = await this.repo.findPermissionById(id, manager);
        if (!permission) {
          throw new AppError("Platform permission not found.", 404);
        }
        if (permission.isSystem) {
          throw new AppError(
            "System platform permissions cannot be deleted.",
            403,
          );
        }
        if (await this.repo.countRoleMappings(id, manager)) {
          throw new AppError(
            "Platform permission is assigned to one or more roles.",
            409,
          );
        }
        await this.repo.delete(id, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const platformPermissionService =
  new PlatformPermissionService();