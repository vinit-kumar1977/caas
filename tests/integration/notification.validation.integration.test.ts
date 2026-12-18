import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { errorHandler } from "../../src/common/errors/error-handler.errors.js";
import { requestMetaMiddleware } from "../../src/common/middlewares/request-meta.middlewares.js";
import notificationRoutes from "../../src/features/notifications/routes/notification.routes.js";

describe("Notification HTTP validation", () => {
  it("rejects email requests without a recipient before enqueueing", async () => {
    const app = express();
    app.use(express.json());
    app.use(requestMetaMiddleware);
    app.use("/api/v1/notifications", notificationRoutes);
    app.use(errorHandler);

    const response = await request(app)
      .post("/api/v1/notifications/send-email")
      .send({
        tenantId: "550e8400-e29b-41d4-a716-446655440000",
        productId: "6ba7b810-9dad-41d1-80b4-00c04fd430c8",
        subject: "Welcome",
        html: "<h1>Welcome</h1>",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
