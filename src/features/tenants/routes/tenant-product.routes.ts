import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/index.js";
import { createTenantProductSchema, updateTenantProductSchema } from "../validations/tenant-product.validations.js";
import { createTenantProductContainer } from "../containers/tenant-product.containers.js";
import { IdSchema } from "../../../common/schemas/query.schemas.js";

const routes = Router();

const {controller} = createTenantProductContainer();

routes.post("/",validateRequest({params:IdSchema,body:createTenantProductSchema}),controller.createTenantProduct);
routes.put("/",validateRequest({params:IdSchema,body:updateTenantProductSchema}),controller.updateTenantProduct);
routes.get("/",validateRequest({params:IdSchema}),controller.getAllTenantProducts);

export default routes;