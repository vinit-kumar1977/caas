import type { AnySchema } from "ajv";
import { TenantStatus } from "../enums/tenant.enums.js";

export interface ICreateTenant {
    code: string;
    name: string;
    subDomain: string;
    status?: TenantStatus;
    settings?: Record<string, unknown>;
}

export interface IUpdateTenant {
    name?: string;
    code: string;
    subDomain: string;
    status?: TenantStatus;
    settings?: Record<string, unknown>;
}

const TENANT_CODE_PATTERN = "^[A-Z][A-Z0-9_]{1,49}$";

const TENANT_NAME_PATTERN =
    "^(?!\\s)(?!.*\\s$)[^\\u0000-\\u001F\\u007F]+$";

const TENANT_SUB_DOMAIN_PATTERN =
    "^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$";

const secureSettingsSchema: AnySchema = {
    type: "object",
    maxProperties: 100,
    propertyNames: {
        not: {
            enum: [
                "__proto__",
                "prototype",
                "constructor",
            ],
        },
    },

    additionalProperties: true,
};

const tenantProperties = {
    code: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        pattern: TENANT_CODE_PATTERN,
    },
    name: {
        type: "string",
        minLength: 2,
        maxLength: 150,
        pattern: TENANT_NAME_PATTERN,
    },
    subDomain: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        pattern: TENANT_SUB_DOMAIN_PATTERN,
    },
    status: {
        type: "string",
        enum: Object.values(TenantStatus),
    },
    settings: secureSettingsSchema,
} as const;

export const createTenantSchema: AnySchema = {
    type: "object",

    additionalProperties: false,
    required: [
        "code",
        "name",
        "subDomain",
    ],
    properties: tenantProperties,
};

export const updateTenantSchema: AnySchema = {
    type: "object",
    additionalProperties: false,
    minProperties: 1,

    properties: {
        name: tenantProperties.name,
        code: tenantProperties.code,
        subDomain: tenantProperties.subDomain,
        status: tenantProperties.status,
        settings: tenantProperties.settings,
    },
};
