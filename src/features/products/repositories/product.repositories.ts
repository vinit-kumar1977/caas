import { DeepPartial, In, IsNull, Not, Repository } from "typeorm";
import { Product } from "../entities/product.entities.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { PRODUCT_QUERY_POLICY } from "../configs/product.configs.js";
import { ProductStatus } from "../enums/product-status.enums.js";

export class ProductRepository {

  private getRepo(): Repository<Product> {
    return AppDataSource.getRepository(Product);
  }

  findProductByCode(code: string) {
    return this.getRepo().findOneBy({ code, deletedAt: IsNull() });
  }

  findProductByCodeExcludeId(code: string, id: string) {
    return this.getRepo().findOneBy({ code, id: Not(id), deletedAt: IsNull() });
  }

  findProductBySubDomain(subDomain: string) {
    return this.getRepo().findOneBy({ subDomain, deletedAt: IsNull() });
  }

  findProductById(id: string) {
    return this.getRepo().findOneBy({ id, deletedAt: IsNull() });
  }

  findProductByIds(ids: string[]) {
    return this.getRepo().findBy({ id: In(ids), deletedAt: IsNull() ,status:ProductStatus.ACTIVE});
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

  create(data: DeepPartial<Product>): Product {
    return this.getRepo().create(data);
  }

  save(product: Product) {
    return this.getRepo().save(product);
  }

  delete(id: string) {
    return this.getRepo().softDelete(id);
  }
}

export const productRepository = new ProductRepository();