
import type { AnySchema } from "ajv";
import { FeatureType, ModuleStatus } from "../enums/module.enums.js";

export type FeatureJsonValue =
    | string
    | number
    | boolean
    | null
    | FeatureJsonValue[]
    | { [key: string]: FeatureJsonValue };

export interface ICreateFeatureCatalog {
    name: string;
    featureType: FeatureType;
    description?: string | null;
    features?: Record<string, FeatureJsonValue>;
    isSystem?: boolean;
    status?: ModuleStatus;
}

export interface IUpdateFeatureCatalog {
    name: string;
    description?: string | null;
    featureType?: FeatureType;
    features?: Record<string, FeatureJsonValue>;
    isSystem?: boolean;
    status?: ModuleStatus;
}

const featureKeySchema = {
    type: "string",
    minLength: 1,
    maxLength: 128,
    pattern: "^[^\\u0000-\\u001F\\u007F]+$",
    not: {
        enum: ["__proto__", "prototype", "constructor"],
    },
} as const;

const primitiveFeatureValueSchema = {
    anyOf: [
        { type: "string", maxLength: 16384 },
        { type: "number" },
        { type: "boolean" },
        { type: "null" },
    ],
} as const;

function createFeaturesSchema(): AnySchema {
    const definitions: Record<string, AnySchema> = {
        featureValue0: primitiveFeatureValueSchema,
    };

    for (let depth = 1; depth <= 16; depth += 1) {
        const childReference = {
            $ref: `#/properties/features/definitions/featureValue${depth - 1}`,
        };

        definitions[`featureValue${depth}`] = {
            anyOf: [
                primitiveFeatureValueSchema,
                {
                    type: "array",
                    maxItems: 1000,
                    items: childReference,
                },
                {
                    type: "object",
                    maxProperties: 1000,
                    propertyNames: featureKeySchema,
                    additionalProperties: childReference,
                },
            ],
        };
    }

    return {
        type: "object",
        maxProperties: 1000,
        maxJsonBytes: 65536,
        propertyNames: featureKeySchema,
        additionalProperties: {
            $ref: "#/properties/features/definitions/featureValue16",
        },
        definitions,
    };
}

const featureCatalogProperties = {
    name: {
        type: "string",
        minLength: 2,
        maxLength: 150,
        pattern: "^(?!\\s)(?!.*\\s$)[^\\u0000-\\u001F\\u007F]+$",
    },
    description: {
        type: ["string", "null"],
        maxLength: 2000,
    },
    featureType: {
        type: "string",
        enum: Object.values(FeatureType),
    },
    features: createFeaturesSchema(),
    isSystem: {
        type: "boolean",
    },
    status: {
        type: "string",
        enum: Object.values(ModuleStatus),
    },
} as const;

export const createFeatureCatalogSchema: AnySchema = {
    type: "object",
    additionalProperties: false,
    required: ["name", "featureType", "features"],
    properties: featureCatalogProperties,
};

export const updateFeatureCatalogSchema: AnySchema = {
    type: "object",
    additionalProperties: false,
    minProperties: 1,
    properties: {
        name: featureCatalogProperties.name,
        description: featureCatalogProperties.description,
        featureType: featureCatalogProperties.featureType,
        features: featureCatalogProperties.features,
        isSystem: featureCatalogProperties.isSystem,
        status: featureCatalogProperties.status,
    },
};
