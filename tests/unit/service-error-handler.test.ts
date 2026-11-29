import { describe, expect, it } from "vitest";
import { QueryFailedError } from "typeorm";
import { AppError } from "../../src/common/errors/app.errors.js";
import { handleServiceError } from "../../src/common/errors/service-error-handler.errors.js";

function databaseError(
  code: string,
  details: { constraint?: string; column?: string } = {},
) {
  const driverError = Object.assign(new Error("database failure"), {
    code,
    ...details,
  });
  return new QueryFailedError("query", [], driverError);
}

describe("handleServiceError", () => {
  it("preserves application errors", () => {
    const error = new AppError("Already reported", 409);

    expect(handleServiceError(error)).toBe(error);
  });

  it.each([
    ["23505", 409, "DUPLICATE_RECORD"],
    ["23503", 409, "FOREIGN_KEY_VIOLATION"],
    ["22P02", 400, "INVALID_INPUT_FORMAT"],
    ["22001", 400, "VALUE_TOO_LONG"],
  ] as const)("maps PostgreSQL code %s to a client error", (code, statusCode, errorCode) => {
    expect(handleServiceError(databaseError(code))).toMatchObject({
      statusCode,
      code: errorCode,
    });
  });

  it("maps missing fields with and without a database column name", () => {
    expect(handleServiceError(databaseError("23502", { column: "name" })))
      .toMatchObject({
        statusCode: 400,
        code: "REQUIRED_FIELD_MISSING",
        message: "name is required.",
        details: [{ field: "name" }],
      });

    expect(handleServiceError(databaseError("23502"))).toMatchObject({
      statusCode: 400,
      code: "REQUIRED_FIELD_MISSING",
      message: "A required field is missing.",
    });
  });

  it("maps known and unknown check constraints", () => {
    expect(handleServiceError(databaseError("23514", {
      constraint: "chk_products_code_format",
    }))).toMatchObject({
      statusCode: 400,
      code: "CHECK_CONSTRAINT_VIOLATION",
      message: "Invalid code value.",
      details: [{ field: "code" }],
    });

    expect(handleServiceError(databaseError("23514", {
      constraint: "some_other_constraint",
    }))).toMatchObject({
      statusCode: 400,
      code: "CHECK_CONSTRAINT_VIOLATION",
      message: "One or more provided values violate a data constraint.",
    });
  });

  it("wraps unknown failures as internal errors", () => {
    expect(handleServiceError(new Error("private details"))).toMatchObject({
      statusCode: 500,
      code: "INTERNAL_SERVER_ERROR",
      isOperational: false,
    });
    expect(handleServiceError(databaseError("unknown"))).toMatchObject({
      statusCode: 500,
      code: "INTERNAL_SERVER_ERROR",
    });
  });
});
