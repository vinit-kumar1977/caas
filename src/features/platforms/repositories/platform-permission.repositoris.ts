import {
  DeepPartial,
  EntityManager,
  In,
  IsNull,
  Not,
  Repository,
} from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { PLATFORM_PERMISSION_QUERY_POLICY } from "../configs/pltform-permission.configs.js";
import { PlatformPermission } from "../entities/platform-permission.entities.js";
import { PlatformRolePermission } from "../entities/platform-role-permission.entities.js";
import { PlatformPermissionStatus } from "../enums/platform.enums.js";

export class PlatformPermissionRepository {
  private getRepo(manager?: EntityManager): Repository<PlatformPermission> {
    return manager
      ? manager.getRepository(PlatformPermission)
      : AppDataSource.getRepository(PlatformPermission);
  }

  findPermissionByCode(code: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ code, deletedAt: IsNull() });
  }

  findPermissionByCodeExcludeId(
    code: string,
    id: string,
    manager?: EntityManager,
  ) {
    return this.getRepo(manager).findOneBy({
      code,
      id: Not(id),
      deletedAt: IsNull(),
    });
  }

  findPermissionById(id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
  }

  async findAllPermissions(query: FullQueryInterface) {
    const qb = this.getRepo()
      .createQueryBuilder("permission")
      .where("permission.deletedAt IS NULL");
    await applySearchSortFilters(
      qb,
      "permission",
      query,
      PLATFORM_PERMISSION_QUERY_POLICY,
    );
    return paginateQuery(qb, query, PLATFORM_PERMISSION_QUERY_POLICY);
  }

  create(data: DeepPartial<PlatformPermission>, manager?: EntityManager) {
    return this.getRepo(manager).create(data);
  }

  save(permission: PlatformPermission, manager?: EntityManager) {
    return this.getRepo(manager).save(permission);
  }

  delete(id: string, manager?: EntityManager) {
    return this.getRepo(manager).softDelete(id);
  }

  async findActivePermissionsByIds(
    ids: string[],
    manager?: EntityManager,
  ): Promise<PlatformPermission[]> {
    if (ids.length === 0) return [];
    return this.getRepo(manager).findBy({
      id: In(ids),
      deletedAt: IsNull(),
      status: PlatformPermissionStatus.ACTIVE,
    });
  }

  async countRoleMappings(
    permissionId: string,
    manager?: EntityManager,
  ): Promise<number> {
    const rolePermissionRepo = manager
      ? manager.getRepository(PlatformRolePermission)
      : AppDataSource.getRepository(PlatformRolePermission);
    return rolePermissionRepo.countBy({ permissionId });
  }
}

export const platformPermissionRepository =
  new PlatformPermissionRepository();