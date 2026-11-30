import { TenantProductController } from "../controllers/tenant-product.controllers.js";
import { TenantProductRepository } from "../repositories/tenant-product.repositories.js";
import { TenantProductService } from "../services/tenant-product.services.js";


export function createTenantProductContainer() {
    const repository = new TenantProductRepository();
    const service = new TenantProductService(repository);
    const controller = new TenantProductController(service);

    return {
        controller,
    };
}