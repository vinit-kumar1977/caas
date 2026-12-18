import { PlatformPermissionController } from "../controllers/platform-permission.controllers.js";
import { PlatformPermissionRepository } from "../repositories/platform-permission.repositoris.js";
import { PlatformPermissionService } from "../services/platform-permission.services.js";

export function createPlatformPermissionContainer() {
  const repository = new PlatformPermissionRepository();
  const service = new PlatformPermissionService(repository);
  const controller = new PlatformPermissionController(service);
  return { controller };
}