import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { productRepository, ProductRepository } from "../../products/repositories/product.repositories.js";
import { TenantProduct } from "../entities/tenant-product.entities.js";
import { TenantProductRepository, tenantProductRepository } from "../repositories/tenant-product.repositories.js";
import { tenantRepository, TenantRepository } from "../repositories/tenant.repositories.js";
import { ICreateTenantProduct, IUpdateTenantProduct } from "../validations/tenant-product.validations.js";

export class TenantProductService {
  constructor(
    private readonly repo: TenantProductRepository = tenantProductRepository,
    private readonly tenantRepo: TenantRepository = tenantRepository,
    private readonly productRepo: ProductRepository = productRepository
  ) { }
  async create(id:string, productIds: ICreateTenantProduct): Promise<any> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        /* validate tenant ID */
        const tenant = await this.tenantRepo.findTenantById(id, manager);
        if (!tenant) throw new AppError("Tenant not found.", 404);
        /* validate product IDs */
        const products = await this.productRepo.findProductByIds(productIds.productIds, manager);
        if (!products.length) throw new AppError("One or more products not found.", 404);
        const tenantProducts = products.map(product =>
          this.repo.create({
            product,
            productId: product.id,
            tenantId: tenant.id,
            tenant,
          }, manager),
        );
        return await this.repo.save(tenantProducts, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllTenantProducts(id: string): Promise<TenantProduct[]> {
    try {
      return this.repo.getProductByTenantId(id);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async update(id: string,productIds: IUpdateTenantProduct): Promise<any> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        /* validate tenant ID */
        const tenant = await this.tenantRepo.findTenantById(id, manager);
        if (!tenant) throw new AppError("Tenant not found.", 409);
        /* validate product IDs */
        const products = await this.productRepo.findProductByIds(productIds.productIds, manager);
        if (!products.length) throw new AppError("One or more products not found.", 404);
        /* delete existing tenant products */
        await this.repo.deleteProductsByTenantId(tenant.id, manager);

        const tenantProducts = products.map(product =>
          this.repo.create({
            product,
            productId: product.id,
            tenantId: tenant.id,
            tenant,
          }, manager),
        );
        return await this.repo.save(tenantProducts, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const tenantProductService = new TenantProductService();