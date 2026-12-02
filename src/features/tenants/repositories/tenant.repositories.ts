import { IsNull, Not } from "typeorm";
import type { DeepPartial, EntityManager, Repository, SelectQueryBuilder } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { Tenant } from "../entities/tenant.entities.js";
import { TenantProduct } from "../entities/tenant-product.entities.js";
import { TENANT_QUERY_POLICY } from "../configs/tenant.configs.js";

function joinTenantProductsForFilter(
  qb: SelectQueryBuilder<Tenant>,
  query: FullQueryInterface,
): void {
  if (query.filters?.some(({ field }) => field === "product_id")) {
    qb.innerJoin(TenantProduct, "tp", "tp.tenant_id = t.id")
      .distinct(true);
  }
}

export class TenantRepository {

  private getRepo(manager?: EntityManager): Repository<Tenant> {
    if (manager) {
      return manager.getRepository(Tenant);
    }
    return AppDataSource.getRepository(Tenant);
  }

  findTenantByCode(code: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ code, deletedAt: IsNull() });
  }

  findTenantByCodeExcludeId(code: string, id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ code, id: Not(id), deletedAt: IsNull() });
  }

  findTenantBySubDomain(subDomain: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ subDomain, deletedAt: IsNull() });
  }

  findTenantById(id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
  }

  async findAllTenants(query: FullQueryInterface) {
    const repository = AppDataSource.getRepository(Tenant);
    const qb = repository
      .createQueryBuilder("t")
      .where("t.deletedAt IS NULL");
    joinTenantProductsForFilter(qb, query);
    await applySearchSortFilters(
      qb,
      "t",
      query,
      TENANT_QUERY_POLICY,
    );
    return paginateQuery(
      qb,
      query,
      TENANT_QUERY_POLICY,
    );
  }

  async findAllTenantsList(query: FullQueryInterface) {
    const repository = AppDataSource.getRepository(Tenant);
    const qb = repository
      .createQueryBuilder("t")
      .where("t.deletedAt IS NULL")
      .andWhere("t.status = :status", { status: "active" })
      .select(["t.id","t.name","t.code"])
    joinTenantProductsForFilter(qb, query);
    await applySearchSortFilters(
      qb,
      "t",
      query,
      TENANT_QUERY_POLICY,
    );
    return paginateQuery(
      qb,
      query,
      TENANT_QUERY_POLICY,
    );
  }

  createQueryBuilder(alias = "t", manager?: EntityManager) {
    return this.getRepo(manager).createQueryBuilder(alias);
  }

  create(data: DeepPartial<Tenant>, manager?: EntityManager): Tenant {
    return this.getRepo(manager).create(data);
  }

  save(tenant: Tenant, manager?: EntityManager) {
    return this.getRepo(manager).save(tenant);
  }

  delete(id: string, manager?: EntityManager) {
    return this.getRepo(manager).softDelete(id);
  }
}

export const tenantRepository = new TenantRepository();