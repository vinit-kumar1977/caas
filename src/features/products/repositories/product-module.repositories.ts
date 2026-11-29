import { DeepPartial, DeleteResult, In, InsertResult, IsNull, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { ProductModule } from "../entities/product-module.entities.js";
import { Module } from "../../modules/entities/module.entities.js";

export class ProductModuleRepository {

  private getRepo(): Repository<ProductModule> {
    return AppDataSource.getRepository(ProductModule);
  }

  private getModuleRepo(): Repository<Module> {
    return AppDataSource.getRepository(Module);
  }

  findActiveModuleByIds(ids: string[]) {
    return this.getModuleRepo().find({
      where: {
        id: In(ids),
        status: "active",
        deletedAt: IsNull(),
      },
    });
  }

  create(productModule: DeepPartial<ProductModule>): ProductModule {
    return this.getRepo().create(productModule);
  }

  save(data: Pick<ProductModule, "product_id" | "module_id" | "sortOrder">[]): Promise<InsertResult> {
    return this.getRepo().insert(data);
  }

  async getProductModulesByProductId(productId: string): Promise<ProductModule[]> {
    return this.getRepo()
      .createQueryBuilder("pm")
      .innerJoinAndSelect("pm.product","product","product.deletedAt IS NULL")
      .innerJoinAndSelect("pm.module","module","module.deletedAt IS NULL AND module.status = :status",{ status: "active" })
      .select(["pm.id","pm.sortOrder","product.id","product.name","module.id","module.name",])
      .where("pm.product_id = :productId", { productId })
      .orderBy("pm.sortOrder", "ASC")
      .addOrderBy("pm.createdAt", "ASC")
      .getMany();
  }

  deleteModulesByProductId(productId: string): Promise<DeleteResult> {
    return this.getRepo().delete({ product_id: productId })
  }
}

export const productModuleRepository = new ProductModuleRepository();