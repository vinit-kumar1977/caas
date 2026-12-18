import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createModuleContainer } from "../containers/module.containers.js";
import { createModuleSchema, moduleFeatureSchema, updateModuleSchema } from "../validations/module.validations.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
const routes = Router();

const {controller} = createModuleContainer();

routes.post("/", validateRequest({body:createModuleSchema}), requireSuperUser, controller.createModule);
routes.get("/",validateRequest({query:fullQuerySchema}), requireSuperUser, controller.getAllModules);
routes.get("/list",validateRequest({query:fullQuerySchema}), requireSuperUser, controller.getAllModulesList);
routes.post("/:id/features",validateRequest({params:IdSchema,body:moduleFeatureSchema}), requireSuperUser, controller.createModuleFeature);
routes.get("/:id/features",validateRequest({params:IdSchema}), requireSuperUser, controller.getModuleFeaturesByModuleId);
routes.put("/:id/features",validateRequest({params:IdSchema,body:moduleFeatureSchema}), requireSuperUser, controller.updateModuleFeature);
routes.get("/:id",validateRequest({params:IdSchema}), requireSuperUser, controller.getModuleDetail);
routes.put("/:id",validateRequest({body:updateModuleSchema,params:IdSchema}), requireSuperUser, controller.updateModule);
routes.delete("/:id",validateRequest({params:IdSchema}), requireSuperUser, controller.deleteModule);

export default routes;