import { describe, expect, it } from "vitest";
import ajv from "../../src/common/middlewares/validations/ajv.validations.js";
import {
  createModuleSchema,
  updateModuleSchema,
} from "../../src/features/modules/validations/module.validations.js";

describe("Module request schemas", () => {
  it("accepts a valid module", () => {
    expect(ajv.validate(createModuleSchema, {
      name: "Billing",
      code: "billing",
      routeKey: "billing/subscriptions",
      settings: { currencies: ["USD"] },
    })).toBe(true);
  });

  it("requires a module code", () => {
    expect(ajv.validate(createModuleSchema, {
      name: "Billing",
      routeKey: "billing",
    })).toBe(false);
  });

  it("rejects invalid route keys and extra properties", () => {
    expect(ajv.validate(createModuleSchema, {
      name: "Billing",
      routeKey: "Billing!",
      unexpected: true,
    })).toBe(false);
  });

  it("requires at least one update field", () => {
    expect(ajv.validate(updateModuleSchema, {})).toBe(false);
    expect(ajv.validate(updateModuleSchema, { name: "Updated Billing" })).toBe(true);
    expect(ajv.validate(updateModuleSchema, { code: "updated_billing" })).toBe(true);
  });
});
