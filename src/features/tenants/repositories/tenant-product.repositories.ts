import type { DeepPartial, EntityManager, InsertResult, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { TenantProduct } from "../entities/tenant-product.entities.js";


export class TenantProductRepository {

  private getRepo(manager?: EntityManager): Repository<TenantProduct> {
    if (manager) {
      return manager.getRepository(TenantProduct);
    }
    return AppDataSource.getRepository(TenantProduct);
  }

  create(productModule: DeepPartial<TenantProduct>, manager?: EntityManager): TenantProduct {
      return this.getRepo(manager).create(productModule);
    }
  
    save(data: Pick<TenantProduct, "productId" | "tenantId" >[], manager?: EntityManager): Promise<InsertResult> {
      return this.getRepo(manager).insert(data);
    }

  findProductsByTenantId(tenantId: string): Promise<TenantProduct[]> {
    return this.getRepo().find({
      where: {
        tenantId: tenantId,
      },
    });
  }

async getProductByTenantId(tenantId: string, manager?: EntityManager): Promise<TenantProduct[]> {
    return this.getRepo(manager)
      .createQueryBuilder("tp")
      .innerJoinAndSelect("tp.product","product","product.deletedAt IS NULL")
      .innerJoinAndSelect("tp.tenant","tenant","tenant.deletedAt IS NULL")
      .select(["tp.id","product.id","product.name","tenant.id","tenant.name",])
      .where("tp.tenant_id = :tenantId", { tenantId })
      .getMany();
  }

  async deleteProductsByTenantId(tenantId: string, manager?: EntityManager): Promise<void> {
    this.getRepo(manager).delete({ tenantId: tenantId });
  }

}

export const tenantProductRepository = new TenantProductRepository();