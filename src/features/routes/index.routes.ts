import { Router } from "express";
import productRoutes from "../products/routes/product.routes.js";
import moduleRoutes from "../modules/routes/module.routes.js"
import featureCatalogRoutes from "../modules/routes/feature-catalog.routes.js"
import swaggerRouter from "./swagger.routes.js"
const routes = Router();

routes.use("/",swaggerRouter)
routes.use("/products", productRoutes);
routes.use("/modules",moduleRoutes);
routes.use("/feature-catalogs",featureCatalogRoutes);

export default routes;