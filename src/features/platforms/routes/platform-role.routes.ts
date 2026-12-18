import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createPlatformRoleContainer } from "../containers/platform-role.containers.js";
import {
  createPlatformRoleSchema,
  platformRolePermissionSchema,
  updatePlatformRoleSchema,
} from "../validations/pltform-role.validations.js";

const routes = Router();
const { controller } = createPlatformRoleContainer();

routes.use(requireSuperUser);
routes.post("/", validateRequest({ body: createPlatformRoleSchema }), controller.createRole);
routes.get("/", validateRequest({ query: fullQuerySchema }), controller.getAllRoles);
routes.get("/:id", validateRequest({ params: IdSchema }), controller.getRoleDetail);
routes.put("/:id", validateRequest({ params: IdSchema, body: updatePlatformRoleSchema }), controller.updateRole);
routes.put("/:id/permissions", validateRequest({ params: IdSchema, body: platformRolePermissionSchema }), controller.replaceRolePermissions);
routes.delete("/:id", validateRequest({ params: IdSchema }), controller.deleteRole);

export default routes;
