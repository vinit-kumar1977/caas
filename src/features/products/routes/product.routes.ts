import { Router } from "express";
import { createProductContainer } from "../containers/product.containers.js";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { createProductSchema, updateProductSchema } from "../validations/product.validations.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { createProductModuleSchema, updateProductModuleSchema } from "../validations/product-module.validations.js";
import { createProductModuleContainer } from "../containers/product-module.containers.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";
const routes = Router();

const {controller} = createProductContainer();
const {productModuleController} = createProductModuleContainer();

routes.post("/", validateRequest({body:createProductSchema}), requireSuperUser, controller.createProduct);
routes.get("/",validateRequest({query:fullQuerySchema}), requireSuperUser, controller.getAllProducts);
routes.get("/list",validateRequest({query:fullQuerySchema}), requireSuperUser, controller.getAllProductsList);
routes.post("/:id/modules",validateRequest({body:createProductModuleSchema,params:IdSchema}), requireSuperUser, productModuleController.createProductModule);
routes.get("/:id/modules",validateRequest({params:IdSchema}), requireSuperUser, productModuleController.getProductModules)
routes.put("/:id/modules",validateRequest({params:IdSchema,body:updateProductModuleSchema}), requireSuperUser, productModuleController.updateProductModule)
routes.get('/:id',validateRequest({params:IdSchema}), requireSuperUser, controller.getProductDetail);
routes.put("/:id",validateRequest({body:updateProductSchema,params:IdSchema}), requireSuperUser, controller.updateProduct);
routes.delete("/:id",validateRequest({params:IdSchema}), requireSuperUser, controller.deleteProduct);

export default routes;