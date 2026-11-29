import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { requestMetaMiddleware } from "../../src/common/middlewares/request-meta.middlewares.js";
import { errorHandler } from "../../src/common/errors/error-handler.errors.js";
import productRoutes from "../../src/features/products/routes/product.routes.js";

describe("Product module HTTP integration", () => {
  const app = express();
  app.use(express.json());
  app.use(requestMetaMiddleware);
  app.use("/api/v1/products", productRoutes);
  app.use(errorHandler);

  it("rejects a product module payload without moduleIds", async () => {
    const response = await request(app)
      .post("/api/v1/products/11111111-1111-4111-8111-111111111111/modules")
      .send({})
      .set("x-request-id", "product-module-test");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects duplicate module IDs", async () => {
    const moduleId = "11111111-1111-4111-8111-111111111111";
    const response = await request(app)
      .post("/api/v1/products/22222222-2222-4222-8222-222222222222/modules")
      .send({ moduleIds: [moduleId, moduleId] })
      .set("x-request-id", "product-module-test");

    expect(response.status).toBe(400);
  });
});
