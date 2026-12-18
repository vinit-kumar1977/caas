import {
  DeepPartial,
  EntityManager,
  IsNull,
  Not,
  Repository,
} from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { PLATFORM_ROLE_QUERY_POLICY } from "../configs/platform-role.configs.js";
import { PlatformRole } from "../entities/platform-role.entities.js";
import { PlatformRolePermission } from "../entities/platform-role-permission.entities.js";
import { PlatformPermissionStatus } from "../enums/platform.enums.js";

export class PlatformRoleRepository {
  private getRepo(manager?: EntityManager): Repository<PlatformRole> {
    return manager
      ? manager.getRepository(PlatformRole)
      : AppDataSource.getRepository(PlatformRole);
  }

  private getRolePermissionRepo(
    manager?: EntityManager,
  ): Repository<PlatformRolePermission> {
    return manager
      ? manager.getRepository(PlatformRolePermission)
      : AppDataSource.getRepository(PlatformRolePermission);
  }

  findRoleByCode(code: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ code, deletedAt: IsNull() });
  }

  findRoleByCodeExcludeId(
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

  findRoleById(id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
  }

  async findAllRoles(query: FullQueryInterface) {
    const qb = this.getRepo()
      .createQueryBuilder("role")
      .where("role.deletedAt IS NULL");
    await applySearchSortFilters(
      qb,
      "role",
      query,
      PLATFORM_ROLE_QUERY_POLICY,
    );
    return paginateQuery(qb, query, PLATFORM_ROLE_QUERY_POLICY);
  }

  create(data: DeepPartial<PlatformRole>, manager?: EntityManager) {
    return this.getRepo(manager).create(data);
  }

  save(role: PlatformRole, manager?: EntityManager) {
    return this.getRepo(manager).save(role);
  }

  delete(id: string, manager?: EntityManager) {
    return this.getRepo(manager).softDelete(id);
  }

  async findRolePermissionsByRoleId(roleId: string) {
    return this.getRolePermissionRepo()
      .createQueryBuilder("rolePermission")
      .innerJoinAndSelect(
        "rolePermission.permission",
        "permission",
        "permission.deletedAt IS NULL AND permission.status = :status",
        { status: PlatformPermissionStatus.ACTIVE },
      )
      .select([
        "rolePermission.id",
        "rolePermission.roleId",
        "rolePermission.permissionId",
        "permission.id",
        "permission.code",
        "permission.name",
        "permission.resource",
        "permission.action",
      ])
      .where("rolePermission.roleId = :roleId", { roleId })
      .orderBy("permission.resource", "ASC")
      .addOrderBy("permission.action", "ASC")
      .getMany();
  }

  createRolePermission(
    data: DeepPartial<PlatformRolePermission>,
    manager?: EntityManager,
  ) {
    return this.getRolePermissionRepo(manager).create(data);
  }

  saveRolePermissions(
    rolePermissions: PlatformRolePermission[],
    manager?: EntityManager,
  ) {
    return this.getRolePermissionRepo(manager).save(rolePermissions);
  }

  removeRolePermissionsByRoleId(roleId: string, manager?: EntityManager) {
    return this.getRolePermissionRepo(manager).delete({ roleId });
  }
}

export const platformRoleRepository = new PlatformRoleRepository();