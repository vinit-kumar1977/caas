import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app.js";

describe("Swagger documentation", () => {
    it("serves the API definition at the URL used by Swagger UI", async () => {
        const response = await request(app)
            .get("/api/v1/docs.json")
            .set("host", "staging.example.test");

        expect(response.status).toBe(200);
        expect(response.body.openapi).toBe("3.0.3");
        expect(response.body.servers).toEqual([
            {
                url: "http://staging.example.test/api/v1",
                description: "HTTP server",
            },
            {
                url: "https://staging.example.test/api/v1",
                description: "HTTPS server",
            },
        ]);
        expect(response.body.paths).toHaveProperty("/products");
    });
});
