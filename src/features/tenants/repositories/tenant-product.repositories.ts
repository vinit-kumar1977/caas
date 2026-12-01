import type { DeepPartial, InsertResult, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { TenantProduct } from "../entities/tenant-product.entities.js";


export class TenantProductRepository {

  private getRepo(): Repository<TenantProduct> {
    return AppDataSource.getRepository(TenantProduct);
  }

  create(productModule: DeepPartial<TenantProduct>): TenantProduct {
      return this.getRepo().create(productModule);
    }
  
    save(data: Pick<TenantProduct, "product_id" | "tenant_id" >[]): Promise<InsertResult> {
      return this.getRepo().insert(data);
    }

  findProductsByTenantId(tenantId: string): Promise<TenantProduct[]> {
    return this.getRepo().find({
      where: {
        tenant_id: tenantId,
      },
    });
  }

async getProductByTenantId(tenantId: string): Promise<TenantProduct[]> {
    return this.getRepo()
      .createQueryBuilder("tp")
      .innerJoinAndSelect("tp.product","product","product.deletedAt IS NULL")
      .innerJoinAndSelect("tp.tenant","tenant","tenant.deletedAt IS NULL")
      .select(["tp.id","product.id","product.name","tenant.id","tenant.name",])
      .where("tp.tenant_id = :tenantId", { tenantId })
      .getMany();
  }

  async deleteProductsByTenantId(tenantId: string): Promise<void> {
    this.getRepo().delete({ tenant_id: tenantId });
  }

}

export const tenantProductRepository = new TenantProductRepository();