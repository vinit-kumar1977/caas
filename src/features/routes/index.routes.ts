import { Router } from "express";
import productRoutes from "../products/routes/product.routes.js";
import moduleRoutes from "../modules/routes/module.routes.js"
import featureCatalogRoutes from "../modules/routes/feature-catalog.routes.js"
import tenantRoutes from "../tenants/routes/tenant.routes.js"
import userRoutes from "../users/routes/user.routes.js"
import authRoutes from "../authentications/routes/auth.routes.js"
import notificationRoutes from "../notifications/routes/notification.routes.js"

const registry: ReadonlyArray<[string, Router]> = [
  ["/products", productRoutes],
  ["/modules", moduleRoutes],
  ["/feature-catalogs", featureCatalogRoutes],
  ["/tenants", tenantRoutes],
  ["/users", userRoutes],
  ["/notifications", notificationRoutes],
];

const v1 = Router();
registry.forEach(([path, router]) => v1.use(path, router));

const routes = Router();
routes.use("/v1/auth", authRoutes);
routes.use("/v1", v1);

export default routes;