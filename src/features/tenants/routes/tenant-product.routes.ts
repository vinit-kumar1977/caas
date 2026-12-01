import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/index.js";
import { createTenantProductSchema, updateTenantProductSchema } from "../validations/tenant-product.validations.js";
import { createTenantProductContainer } from "../containers/tenant-product.containers.js";

const routes = Router({mergeParams: true});

const {controller} = createTenantProductContainer();

routes.post("/",validateRequest({body:createTenantProductSchema}),controller.createTenantProduct);
routes.put("/",validateRequest({body:updateTenantProductSchema}),controller.updateTenantProduct);
routes.get("/",controller.getAllTenantProducts);

export default routes;