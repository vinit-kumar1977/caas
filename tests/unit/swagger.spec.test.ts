import { Router } from "express";
import { describe, expect, it } from "vitest";
import { createSwaggerSpec } from "../../src/configs/swagger/swagger.config.js";

describe("Swagger specification", () => {
    it("contains the API operations and reusable security scheme", () => {
        const spec = createSwaggerSpec() as {
            openapi?: string;
            paths?: Record<string, unknown>;
            servers?: Array<{ url: string }>;
            components?: {
                securitySchemes?: Record<string, unknown>;
            };
        };

        expect(spec.openapi).toBe("3.0.3");
        expect(spec.servers).toEqual([
            { url: "/api/v1", description: "Current server" },
        ]);
        expect(Object.keys(spec.paths ?? {}).sort()).toEqual([
            "/feature-catalogs",
            "/feature-catalogs/list",
            "/feature-catalogs/{id}",
            "/health",
            "/modules",
            "/modules/list",
            "/modules/{id}",
            "/modules/{id}/features",
            "/products",
            "/products/list",
            "/products/{id}",
            "/products/{id}/modules",
            "/tenants",
            "/tenants/list",
            "/tenants/{id}",
            "/tenants/{id}/products",
        ]);
        expect(spec.components?.securitySchemes).toHaveProperty("bearerAuth");
    });

    it("automatically documents routes added to mounted routers", () => {
        const apiRouter = Router();
        const inventoryRouter = Router();

        inventoryRouter.get("/", (_req, res) => res.sendStatus(200));
        inventoryRouter.post("/:id/stock", (_req, res) => res.sendStatus(201));
        apiRouter.use("/v1/inventory", inventoryRouter);

        const spec = createSwaggerSpec(apiRouter) as {
            paths?: Record<string, Record<string, unknown>>;
        };

        expect(spec.paths).toHaveProperty("/inventory");
        expect(spec.paths).toHaveProperty("/inventory/{id}/stock");
        expect(spec.paths?.["/inventory"]).toHaveProperty("get");
        expect(spec.paths?.["/inventory/{id}/stock"]).toHaveProperty("post");
    });
});
