import { NotificationController } from "../controllers/notification.controllers.js";
import { NotificationService } from "../services/notification.services.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { NotificationProviderRegistry } from "../registries/notification.registries.js";
import { createDefaultProviders } from "../providers/notification.providers.js";
import { NotificationRepository } from "../repositories/notification.repositories.js";

export function createNotificationContainer() {
    const registry = new NotificationProviderRegistry();
    for (const provider of createDefaultProviders()) {
        registry.register(provider);
    }
    const repository = new NotificationRepository(AppDataSource);
    const service = new NotificationService(repository, registry);
    const controller = new NotificationController(service);

    return {
        controller,
    };
}