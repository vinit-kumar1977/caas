import { describe, expect, it } from "vitest";
import { swaggerSpec } from "../../src/configs/swagger/swagger.config.js";

describe("Swagger specification", () => {
    it("contains the API operations and reusable security scheme", () => {
        const spec = swaggerSpec as {
            openapi?: string;
            paths?: Record<string, unknown>;
            components?: {
                securitySchemes?: Record<string, unknown>;
            };
        };

        expect(spec.openapi).toBe("3.0.3");
        expect(spec.paths).toHaveProperty("/products");
        expect(spec.paths).toHaveProperty("/modules");
        expect(spec.paths).toHaveProperty("/feature-catalogs");
        expect(spec.components?.securitySchemes).toHaveProperty("bearerAuth");
    });
});
