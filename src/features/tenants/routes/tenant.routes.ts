import { Router } from "express";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createTenantContainer } from "../containers/tenant.containers.js";
import { validateRequest } from "../../../common/middlewares/validations/index.js";
import { createTenantSchema, updateTenantSchema } from "../validations/tenant.validations.js";
import tenantProductRoutes from "./tenant-product.routes.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";

const routes = Router();

const {controller} = createTenantContainer();

routes.use(requireSuperUser);
routes.post("/", validateRequest({body:createTenantSchema}), controller.createTenant);
routes.get("/",validateRequest({query:fullQuerySchema}),controller.getAllTenants);
routes.get("/list",validateRequest({query:fullQuerySchema}),controller.getAllTenantsList);
routes.get('/:id',validateRequest({params:IdSchema}),controller.getTenantDetail);
routes.put("/:id",validateRequest({body:updateTenantSchema,params:IdSchema}),controller.updateTenant);
routes.delete("/:id",validateRequest({params:IdSchema}),controller.deleteTenant);
routes.use("/:id/products",validateRequest({params:IdSchema}),tenantProductRoutes);

export default routes;