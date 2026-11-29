import { FeatureCatalogController } from "../controllers/feature-catalog.controllers.js";
import { FeatureCatalogRepository } from "../repositories/feature-catalog.repositories.js";
import { FeatureCatalogService } from "../services/feature-catalog.services.js";

export function createFeatureCatalogContainer() {

    const repository = new FeatureCatalogRepository();
    const service = new FeatureCatalogService(repository);
    const controller = new FeatureCatalogController(service);

    return {
        controller,
    };
}