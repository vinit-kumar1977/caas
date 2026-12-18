import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
import { createPlatformUserContainer } from "../containers/platform-user.containers.js";
import {
  createPlatformUserSchema,
  updatePlatformUserSchema,
} from "../validations/platform-user.validations.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";

const routes = Router();
const { controller } = createPlatformUserContainer();

routes.post(
  "/",
  requireSuperUser,
  validateRequest({ body: createPlatformUserSchema }),
  controller.create,
);

routes.get(
  "/",
  requireSuperUser,
  validateRequest({ query: fullQuerySchema }),
  controller.getAll,
);

routes.get(
  "/:id",
  requireSuperUser,
  validateRequest({ params: IdSchema }),
  controller.getById,
);

routes.put(
  "/:id",
  requireSuperUser,
  validateRequest({ params: IdSchema, body: updatePlatformUserSchema }),
  controller.update,
);

routes.delete(
  "/:id",
  requireSuperUser,
  validateRequest({ params: IdSchema }),
  controller.delete,
);

export default routes;
