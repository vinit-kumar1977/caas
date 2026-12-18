import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createFeatureCatalogSchema, updateFeatureCatalogSchema } from "../validations/feature-catalog.validations.js";
import { createFeatureCatalogContainer } from "../containers/feature-catalog.containers.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
const routes = Router();

const {controller} = createFeatureCatalogContainer();

routes.post("/", validateRequest({body:createFeatureCatalogSchema}), requireSuperUser, controller.createFeatureCatalog);
routes.get("/",validateRequest({query:fullQuerySchema}), requireSuperUser, controller.getAllFeatureCatalogs);
routes.get("/list",validateRequest({query:fullQuerySchema}), requireSuperUser, controller.getAllFeatureCatalogsList);
routes.get("/:id",validateRequest({params:IdSchema}), requireSuperUser, controller.getFeatureCatalogDetail);
routes.put("/:id",validateRequest({body:updateFeatureCatalogSchema,params:IdSchema}), requireSuperUser, controller.updateFeatureCatalog);
routes.delete("/:id",validateRequest({params:IdSchema}), requireSuperUser, controller.deleteFeatureCatalog);

export default routes;