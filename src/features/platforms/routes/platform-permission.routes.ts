import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createPlatformPermissionContainer } from "../containers/platform-permission.containers.js";
import {
  createPlatformPermissionSchema,
  updatePlatformPermissionSchema,
} from "../validations/platform-permission.validations.js";

const routes = Router();
const { controller } = createPlatformPermissionContainer();

routes.use(requireSuperUser);
routes.post("/", validateRequest({ body: createPlatformPermissionSchema }), controller.createPermission);
routes.get("/", validateRequest({ query: fullQuerySchema }), controller.getAllPermissions);
routes.get("/:id", validateRequest({ params: IdSchema }), controller.getPermissionDetail);
routes.put("/:id", validateRequest({ params: IdSchema, body: updatePlatformPermissionSchema }), controller.updatePermission);
routes.delete("/:id", validateRequest({ params: IdSchema }), controller.deletePermission);

export default routes;
