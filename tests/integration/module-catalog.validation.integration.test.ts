import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { errorHandler } from "../../src/common/errors/error-handler.errors.js";
import { requestMetaMiddleware } from "../../src/common/middlewares/request-meta.middlewares.js";
import featureCatalogRoutes from "../../src/features/modules/routes/feature-catalog.routes.js";
import moduleRoutes from "../../src/features/modules/routes/module.routes.js";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use(requestMetaMiddleware);
  app.use("/api/v1/modules", moduleRoutes);
  app.use("/api/v1/feature-catalogs", featureCatalogRoutes);
  app.use(errorHandler);
  return app;
}

describe("Module and feature-catalog HTTP validation", () => {
  it("rejects malformed module creates and feature associations", async () => {
    const app = createApp();
    const badModule = await request(app)
      .post("/api/v1/modules")
      .send({ name: "Billing", routeKey: "Billing!" });
    const badAssociation = await request(app)
      .post("/api/v1/modules/11111111-1111-4111-8111-111111111111/features")
      .send({ featureIds: ["not-a-uuid"] });

    expect(badModule.status).toBe(400);
    expect(badModule.body.error.code).toBe("VALIDATION_ERROR");
    expect(badAssociation.status).toBe(400);
    expect(badAssociation.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects incomplete or invalid feature-catalog payloads", async () => {
    const app = createApp();
    const missingFeatures = await request(app)
      .post("/api/v1/feature-catalogs")
      .send({ name: "Audit log", featureType: "boolean" });
    const invalidUpdate = await request(app)
      .put("/api/v1/feature-catalogs/11111111-1111-4111-8111-111111111111")
      .send({});

    expect(missingFeatures.status).toBe(400);
    expect(missingFeatures.body.error.code).toBe("VALIDATION_ERROR");
    expect(invalidUpdate.status).toBe(400);
    expect(invalidUpdate.body.error.code).toBe("VALIDATION_ERROR");
  });
});
