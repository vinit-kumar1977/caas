import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createModuleContainer } from "../containers/module.containers.js";
import { createModuleSchema, moduleFeatureSchema, updateModuleSchema } from "../validations/module.validations.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
const routes = Router();

const {controller} = createModuleContainer();

routes.use(requireSuperUser);
routes.post("/", validateRequest({body:createModuleSchema}), controller.createModule);
routes.get("/",validateRequest({query:fullQuerySchema}),controller.getAllModules);
routes.get("/list",validateRequest({query:fullQuerySchema}),controller.getAllModulesList);
routes.post("/:id/features",validateRequest({params:IdSchema,body:moduleFeatureSchema}),controller.createModuleFeature);
routes.get("/:id/features",validateRequest({params:IdSchema}),controller.getModuleFeaturesByModuleId);
routes.put("/:id/features",validateRequest({params:IdSchema,body:moduleFeatureSchema}),controller.updateModuleFeature);
routes.get("/:id",validateRequest({params:IdSchema}),controller.getModuleDetail);
routes.put("/:id",validateRequest({body:updateModuleSchema,params:IdSchema}),controller.updateModule);
routes.delete("/:id",validateRequest({params:IdSchema}),controller.deleteModule);

export default routes;