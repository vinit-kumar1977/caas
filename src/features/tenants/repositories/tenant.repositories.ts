import { IsNull, Not } from "typeorm";
import type { DeepPartial, Repository, SelectQueryBuilder } from "typeorm";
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
    qb.innerJoin(TenantProduct, "tp", "tp.tenant_id = p.id")
      .distinct(true);
  }
}

export class TenantRepository {

  private getRepo(): Repository<Tenant> {
    return AppDataSource.getRepository(Tenant);
  }

  findTenantByCode(code: string) {
    return this.getRepo().findOneBy({ code, deletedAt: IsNull() });
  }

  findTenantByCodeExcludeId(code: string, id: string) {
    return this.getRepo().findOneBy({ code, id: Not(id), deletedAt: IsNull() });
  }

  findTenantBySubDomain(subDomain: string) {
    return this.getRepo().findOneBy({ subDomain, deletedAt: IsNull() });
  }

  findTenantById(id: string) {
    return this.getRepo().findOneBy({ id, deletedAt: IsNull() });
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

  createQueryBuilder(alias = "t") {
    return this.getRepo().createQueryBuilder(alias);
  }

  create(data: DeepPartial<Tenant>): Tenant {
    return this.getRepo().create(data);
  }

  save(tenant: Tenant) {
    return this.getRepo().save(tenant);
  }

  delete(id: string) {
    return this.getRepo().softDelete(id);
  }
}

export const tenantRepository = new TenantRepository();