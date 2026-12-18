import "dotenv/config";
import {
  AppDataSource,
  initializeDataBase,
} from "../../../infrastructures/database/data-source.database.js";
import { superUserBootstrapService } from "../services/super-user-bootstrap.services.js";
import { createNotificationModule } from "../../notifications/index.js";

async function run(): Promise<void> {
  try {
    await initializeDataBase();
    const notificationModule = createNotificationModule({
      dataSource: AppDataSource,
    });
    const result = await superUserBootstrapService.run({
      enqueue: (payload) => notificationModule.service.enqueue(payload),
      processNext: () => notificationModule.worker.processNext(),
    });
    console.log(
      result.invitationSent
        ? "First-run superuser invitation sent."
        : "Superuser bootstrap already complete or disabled.",
    );
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

void run().catch((error: unknown) => {
  console.error("Superuser bootstrap failed:", error);
  process.exitCode = 1;
});
