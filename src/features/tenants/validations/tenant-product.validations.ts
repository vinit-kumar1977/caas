import { JSONSchemaType } from "ajv";

export interface ICreateTenantProduct {
    readonly productIds: string[];
}

export interface IUpdateTenantProduct {
    readonly productIds: string[];
}

const UUID_PATTERN = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$";

export const createTenantProductSchema: JSONSchemaType<ICreateTenantProduct> = {
    type: "object",
    properties: {
        productIds: {
            type: "array",
            items: {
                type: "string",
                pattern: UUID_PATTERN,
                format: "uuid",
                minLength: 36,
                maxLength: 36,
            },
            minItems: 1,
            maxItems: 100,
            uniqueItems: true,
        },
    },
    required: ["productIds"],
    additionalProperties: false,
};

export const updateTenantProductSchema: JSONSchemaType<IUpdateTenantProduct> = {
    type: "object",
    properties: {
        productIds: {
            type: "array",
            items: {
                type: "string",
                format: "uuid",
                pattern: UUID_PATTERN,
                minLength: 36,
                maxLength: 36,
            },
            maxItems: 100,
            uniqueItems: true,
        },
    },
    additionalProperties: false,
    required: ["productIds"],
};