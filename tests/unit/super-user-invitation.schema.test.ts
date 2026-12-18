import { describe, expect, it } from "vitest";
import ajv from "../../src/common/middlewares/validations/ajv.validations.js";
import { acceptSuperUserInvitationSchema } from "../../src/features/platforms/validations/platform-user.validations.js";

describe("Superuser invitation schema", () => {
  it("accepts the frontend's 9-character password", () => {
    const validate = ajv.compile(acceptSuperUserInvitationSchema);

    expect(validate({
      token: "a".repeat(64),
      password: "Vinit@123",
    })).toBe(true);
  });
});
