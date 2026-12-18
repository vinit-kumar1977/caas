import { Router } from "express";
import productRoutes from "../products/routes/product.routes.js";
import moduleRoutes from "../modules/routes/module.routes.js"
import featureCatalogRoutes from "../modules/routes/feature-catalog.routes.js"
import tenantRoutes from "../tenants/routes/tenant.routes.js"
import userRoutes from "../users/routes/user.routes.js"
import authRoutes from "../authentications/routes/auth.routes.js"
import notificationRoutes from "../notifications/routes/notification.routes.js"
import platformRoleRoutes from "../platforms/routes/platform-role.routes.js"
import platformPermissionRoutes from "../platforms/routes/platform-permission.routes.js"
import platformUserRoutes from "../platforms/routes/platform-user.routes.js"
import superUserInvitationRoutes from "../platforms/routes/super-user-invitation.routes.js"

const registry: ReadonlyArray<[string, Router]> = [
  ["/products", productRoutes],
  ["/modules", moduleRoutes],
  ["/feature-catalogs", featureCatalogRoutes],
  ["/tenants", tenantRoutes],
  ["/users", userRoutes],
  ["/notifications", notificationRoutes],
  ["/platform/roles", platformRoleRoutes],
  ["/platform/permissions", platformPermissionRoutes],
  ["/platform/users", platformUserRoutes],
];

const v1 = Router();
registry.forEach(([path, router]) => v1.use(path, router));

const routes = Router();
routes.use("/v1/auth", authRoutes);
routes.use("/v1/auth/super-user/invitation", superUserInvitationRoutes);
routes.use("/v1", v1);

export default routes;