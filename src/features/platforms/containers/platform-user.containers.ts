import { PlatformUserController } from "../controllers/platform-user.controllers.js";
import { PlatformUserRepository } from "../repositories/platform-user.repositoris.js";
import { PlatformUserService } from "../services/platform-user.services.js";

export function createPlatformUserContainer() {
  const repository = new PlatformUserRepository();
  const service = new PlatformUserService(repository);
  const controller = new PlatformUserController(service);
  return { controller };
}
