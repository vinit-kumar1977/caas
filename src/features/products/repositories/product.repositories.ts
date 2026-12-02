import { DeepPartial, EntityManager, In, IsNull, Not, Repository } from "typeorm";
import { Product } from "../entities/product.entities.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { PRODUCT_QUERY_POLICY } from "../configs/product.configs.js";
import { ProductStatus } from "../enums/product-status.enums.js";

export class ProductRepository {

  private getRepo(manager?: EntityManager): Repository<Product> {
    if (manager) {
      return manager.getRepository(Product);
    }
    return AppDataSource.getRepository(Product);
  }

  findProductByCode(code: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ code, deletedAt: IsNull() });
  }

  findProductByCodeExcludeId(code: string, id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ code, id: Not(id), deletedAt: IsNull() });
  }

  findProductBySubDomain(subDomain: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ subDomain, deletedAt: IsNull() });
  }

  findProductById(id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
  }

  findProductByIds(ids: string[], manager?: EntityManager) {
    return this.getRepo(manager).findBy({ id: In(ids), deletedAt: IsNull() ,status:ProductStatus.ACTIVE});
  }

  async findAllProducts(query: FullQueryInterface) {
    const repository = AppDataSource.getRepository(Product);
    const qb = repository
      .createQueryBuilder("p")
      .where("p.deletedAt IS NULL")
    await applySearchSortFilters(
      qb,
      "p",
      query,
      PRODUCT_QUERY_POLICY,
    );
    return paginateQuery(
      qb,
      query,
      PRODUCT_QUERY_POLICY,
    );
  }

  async findAllProductsList(query: FullQueryInterface) {
    const repository = AppDataSource.getRepository(Product);
    const qb = repository
      .createQueryBuilder("p")
      .where("p.deletedAt IS NULL")
      .andWhere("p.status = :status", { status: ProductStatus.ACTIVE })
      .select(["p.id","p.name","p.code","p.logo"])
    await applySearchSortFilters(
      qb,
      "p",
      query,
      PRODUCT_QUERY_POLICY,
    );
    return paginateQuery(
      qb,
      query,
      PRODUCT_QUERY_POLICY,
    );
  }

  createQueryBuilder(alias = "p") {
    return this.getRepo().createQueryBuilder(alias);
  }

  create(data: DeepPartial<Product>, manager?: EntityManager): Product {
    return this.getRepo(manager).create(data);
  }

  save(product: Product, manager?: EntityManager) {
    return this.getRepo(manager).save(product);
  }

  delete(id: string, manager?: EntityManager) {
    return this.getRepo(manager).softDelete(id);
  }
}

export const productRepository = new ProductRepository();