
import { DataSource } from "typeorm";
import { createDefaultProviders, SocketEmitter } from "./providers/notification.providers.js";
import { NotificationService } from "./services/notification.services.js";
import { NotificationWorker } from "./workers/notification.workers.js";
import { NotificationProviderRegistry } from "./registries/notification.registries.js";
import { validateNotificationConfig } from "./configs/notification.configs.js";
import { NotificationJob } from "./entities/notification-job.entities.js";
import { NotificationPreference } from "./entities/notification-preference.entities.js";
import { NotificationTemplate } from "./entities/notification-template.entities.js";
import { NotificationRepository } from "./repositories/notification.repositories.js";


// Export enums
export * from "./enums/notification.enums.js";

// Export providers
export * from "./providers/notification.providers.js";
    
/**
 * Notification module options
 */
export interface NotificationModuleOptions {
    dataSource: DataSource;
    emitSocket?: SocketEmitter;
}

/**
 * Notification module instance
 */
export interface NotificationModule {
    service: NotificationService;
    worker: NotificationWorker;
    registry: NotificationProviderRegistry;
}

/**
 * Create and initialize notification module
 */
export function createNotificationModule(
    options: NotificationModuleOptions
): NotificationModule {
    const { dataSource, emitSocket } = options;

    // 1. Validate configuration
    validateNotificationConfig();

    // 2. Validate database connection
    if (!dataSource) {
        throw new Error(
            "[Notification] TypeORM DataSource is required"
        );
    }

    if (!dataSource.isInitialized) {
        throw new Error(
            "[Notification] Initialize TypeORM DataSource before creating notification module"
        );
    }

    // 3. Validate entity registration
    const registeredEntities = dataSource.entityMetadatas.map(
        (meta) => meta.target
    );

    if (!registeredEntities.includes(NotificationJob)) {
        throw new Error(
            "[Notification] NotificationJob entity is missing from TypeORM DataSource"
        );
    }

    if (!registeredEntities.includes(NotificationPreference)) {
        throw new Error(
            "[Notification] NotificationPreference entity is missing from TypeORM DataSource"
        );
    }

    if (!registeredEntities.includes(NotificationTemplate)) {
        throw new Error(
            "[Notification] NotificationTemplate entity is missing from TypeORM DataSource"
        );
    }

    // 4. Create provider registry
    const registry = new NotificationProviderRegistry();

    // 5. Register notification providers
    const providers = createDefaultProviders(emitSocket);

    for (const provider of providers) {
        registry.register(provider);
    }

    // 6. Initialize notification repository
    const repository = new NotificationRepository(dataSource);

    // 7. Initialize notification service and worker
    const service = new NotificationService(repository, registry);
    const worker = new NotificationWorker(
        repository,
        registry
    );

    // 8. Log registered channels
    console.info(
        "[Notification] Registered channels:",
        registry.channels()
    );

    return {
        service,
        worker,
        registry,
    };
}
