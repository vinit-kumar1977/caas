import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import { errorHandler } from "../../src/common/errors/error-handler.errors.js";

function createApp() {
  const app = express();
  app.get("/app-error", (_req, _res, next) => {
    next(new AppError("Invalid input", 422, {
      code: "VALIDATION_ERROR",
      details: [{ field: "name" }],
    }));
  });
  app.get("/unexpected-error", (_req, _res) => {
    throw new Error("database password leaked");
  });
  app.get("/unknown-error", (_req, _res, next) => next("unknown failure"));
  app.use(errorHandler);
  return app;
}

describe("HTTP error handler", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("serializes application errors with status, code, details, and request path", async () => {
    const response = await request(createApp()).get("/app-error");

    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({
      success: false,
      statusCode: 422,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input",
        details: [{ field: "name" }],
      },
      path: "/app-error",
    });
  });

  it("hides unexpected error messages in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await request(createApp()).get("/unexpected-error");

    expect(response.status).toBe(500);
    expect(response.body.error.message).toBe("Internal server error");
    expect(response.body.error.message).not.toContain("password");
  });

  it("uses a generic response for non-Error values", async () => {
    const response = await request(createApp()).get("/unknown-error");

    expect(response.status).toBe(500);
    expect(response.body.error).toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal server error",
    });
  });
});
