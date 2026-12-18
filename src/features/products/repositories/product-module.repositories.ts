import { DeepPartial, DeleteResult, EntityManager, In, InsertResult, IsNull, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { ProductModule } from "../entities/product-module.entities.js";
import { Module } from "../../modules/entities/module.entities.js";

export class ProductModuleRepository {

  private getRepo(manager?: EntityManager): Repository<ProductModule> {
    if (manager) {
      return manager.getRepository(ProductModule);
    }
    return AppDataSource.getRepository(ProductModule);
  }

  private getModuleRepo(manager?: EntityManager): Repository<Module> {
    if (manager) {
      return manager.getRepository(Module);
    }
    return AppDataSource.getRepository(Module);
  }

  findActiveModuleByIds(ids: string[], manager?: EntityManager) {
    return this.getModuleRepo(manager).find({
      where: {
        id: In(ids),
        status: "active",
        deletedAt: IsNull(),
      },
    });
  }

  create(productModule: DeepPartial<ProductModule>, manager?: EntityManager): ProductModule {
    return this.getRepo(manager).create(productModule);
  }

  save(data: Pick<ProductModule, "product_id" | "module_id" | "sortOrder">[], manager?: EntityManager): Promise<InsertResult> {
    return this.getRepo(manager).insert(data);
  }

  async getProductModulesByProductId(productId: string): Promise<ProductModule[]> {
    return this.getRepo()
      .createQueryBuilder("pm")
      .innerJoinAndSelect("pm.product","product","product.deletedAt IS NULL")
      .innerJoinAndSelect("pm.module","module","module.deletedAt IS NULL")
      .select(["pm.id","pm.sortOrder","product.id","product.name","module.id","module.name",])
      .where("pm.product_id = :productId", { productId })
      .orderBy("pm.sortOrder", "ASC")
      .addOrderBy("pm.createdAt", "ASC")
      .getMany();
  }

  deleteModulesByProductId(productId: string, manager?: EntityManager): Promise<DeleteResult> {
    return this.getRepo(manager).delete({ product_id: productId })
  }
}

export const productModuleRepository = new ProductModuleRepository();