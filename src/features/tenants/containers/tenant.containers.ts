import { TenantController } from "../controllers/tenant.controllers.js";
import { TenantRepository } from "../repositories/tenant.repositories.js";
import { TenantService } from "../services/tenant.services.js";


export function createTenantContainer() {

    const repository = new TenantRepository();
    const service = new TenantService(repository);
    const controller = new TenantController(service);

    return {
        controller,
    };
}