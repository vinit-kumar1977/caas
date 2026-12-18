import type { AnySchema } from "ajv";
import { PlatformPermissionStatus } from "../enums/platform.enums.js";

export interface ICreatePlatformPermission {
  code: string;
  name: string;
  resource: string;
  action: string;
  description?: string | null;
  status?: PlatformPermissionStatus;
  isSystem?: boolean;
}

export interface IUpdatePlatformPermission {
  name?: string;
  description?: string | null;
  status?: PlatformPermissionStatus;
}

const permissionProperties = {
  code: {
    type: "string",
    minLength: 5,
    maxLength: 200,
    pattern: "^[a-z][a-z0-9_-]{1,99}\\.[a-z][a-z0-9_-]{1,99}$",
  },
  name: {
    type: "string",
    minLength: 2,
    maxLength: 150,
    pattern: "^(?!\\s)(?!.*\\s$)[^\\u0000-\\u001F\\u007F]+$",
  },
  resource: {
    type: "string",
    minLength: 2,
    maxLength: 100,
    pattern: "^[a-z][a-z0-9_-]{1,99}$",
  },
  action: {
    type: "string",
    minLength: 2,
    maxLength: 100,
    pattern: "^[a-z][a-z0-9_-]{1,99}$",
  },
  description: {
    type: ["string", "null"],
    maxLength: 2000,
  },
  status: {
    type: "string",
    enum: Object.values(PlatformPermissionStatus),
  },
  isSystem: {
    type: "boolean",
  },
} as const;

export const createPlatformPermissionSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  required: ["code", "name", "resource", "action"],
  properties: permissionProperties,
};

export const updatePlatformPermissionSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    name: permissionProperties.name,
    description: permissionProperties.description,
    status: permissionProperties.status,
  },
};