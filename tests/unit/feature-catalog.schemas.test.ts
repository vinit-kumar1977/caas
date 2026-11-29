import { describe, expect, it } from "vitest";
import ajv from "../../src/common/middlewares/validations/ajv.validations.js";
import {
    createFeatureCatalogSchema,
    updateFeatureCatalogSchema,
} from "../../src/features/modules/validations/feature-catalog.validations.js";

describe("Feature catalog request schemas", () => {
    it("accepts a valid feature catalog with bounded JSON values", () => {
        const validate = ajv.compile(createFeatureCatalogSchema);

        expect(validate({
            code: "AUDIT_LOG",
            name: "Audit log",
            featureType: "boolean",
            features: { retention: { days: 90 }, enabled: true },
        })).toBe(true);
    });

    it("rejects unknown fields and invalid enum values", () => {
        const validate = ajv.compile(createFeatureCatalogSchema);

        expect(validate({
            code: "AUDIT_LOG",
            name: "Audit log",
            featureType: "unknown",
            unexpected: true,
        })).toBe(false);
    });

    it("rejects prototype-sensitive keys at nested levels", () => {
        const validate = ajv.compile(createFeatureCatalogSchema);

        expect(validate({
            code: "AUDIT_LOG",
            name: "Audit log",
            featureType: "boolean",
            features: { options: { constructor: "blocked" } },
        })).toBe(false);
    });

    it("rejects excessive nesting and payload sizes", () => {
        const validate = ajv.compile(createFeatureCatalogSchema);
        let nestedValue: unknown = "leaf";

        for (let depth = 0; depth < 17; depth += 1) {
            nestedValue = { child: nestedValue };
        }

        expect(validate({
            code: "AUDIT_LOG",
            name: "Audit log",
            featureType: "boolean",
            features: { nested: nestedValue },
        })).toBe(false);

        const oversizedFeatures = Object.fromEntries(
            Array.from({ length: 1000 }, (_, index) => [
                `key${index}`,
                "x".repeat(100),
            ]),
        );

        expect(validate({
            code: "AUDIT_LOG",
            name: "Audit log",
            featureType: "boolean",
            features: oversizedFeatures,
        })).toBe(false);
    });

    it("requires at least one valid field when updating", () => {
        const validate = ajv.compile(updateFeatureCatalogSchema);

        expect(validate({})).toBe(false);
        expect(validate({ status: "invalid" })).toBe(false);
    });
});
