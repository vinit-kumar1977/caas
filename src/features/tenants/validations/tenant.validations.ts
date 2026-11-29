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
    code?: string;
    name?: string;
    subDomain?: string;
    status?: TenantStatus;
    settings?: Record<string, unknown>;
}

const tenantProperties = {
    code: {
        type: "string",
        minLength: 2,
        maxLength: 50,
        pattern: "^[A-Z][A-Z0-9_]{1,49}$",
    },

    name: {
        type: "string",
        minLength: 2,
        maxLength: 150,
        pattern: "^(?!\\s)(?!.*\\s$)[^\\u0000-\\u001F\\u007F]+$",
    },

    subDomain: {
        type: "string",
        minLength: 1,
        maxLength: 100,
        pattern: "^[a-z0-9]([a-z0-9-]{0,98}[a-z0-9])?$",
    },

    status: {
        type: "string",
        enum: Object.values(TenantStatus),
    },

    settings: {
        type: "object",
        maxProperties: 1000,
        additionalProperties: true,
    },
} as const;

export const createTenantSchema: AnySchema = {
    type: "object",
    additionalProperties: false,
    required: ["code", "name", "subDomain"],
    properties: tenantProperties,
};

export const updateTenantSchema: AnySchema = {
    type: "object",
    additionalProperties: false,
    minProperties: 1,
    properties: tenantProperties,
};