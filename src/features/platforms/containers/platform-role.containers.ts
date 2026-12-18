import { PlatformRoleController } from "../controllers/platform-role.controllers.js";
import { PlatformRoleRepository } from "../repositories/platform-role.services.js";
import { PlatformRoleService } from "../services/platform-role.services.js";

export function createPlatformRoleContainer() {
  const repository = new PlatformRoleRepository();
  const service = new PlatformRoleService(repository);
  const controller = new PlatformRoleController(service);
  return { controller };
}