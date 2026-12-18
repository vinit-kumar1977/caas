import type { AnySchema } from "ajv";
import { PlatformRoleStatus } from "../enums/platform.enums.js";

export interface ICreatePlatformRole {
  code: string;
  name: string;
  description?: string | null;
  status?: PlatformRoleStatus;
  isSystem?: boolean;
}

export interface IUpdatePlatformRole {
  name?: string;
  description?: string | null;
  status?: PlatformRoleStatus;
}

const roleProperties = {
  code: {
    type: "string",
    minLength: 3,
    maxLength: 100,
    pattern: "^[a-z][a-z0-9_]{2,99}$",
  },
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
  status: {
    type: "string",
    enum: Object.values(PlatformRoleStatus),
  },
  isSystem: {
    type: "boolean",
  },
} as const;

export const createPlatformRoleSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  required: ["code", "name"],
  properties: roleProperties,
};

export const updatePlatformRoleSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    name: roleProperties.name,
    description: roleProperties.description,
    status: roleProperties.status,
  },
};

export const platformRolePermissionSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  required: ["permissionIds"],
  properties: {
    permissionIds: {
      type: "array",
      maxItems: 1000,
      uniqueItems: true,
      items: {
        type: "string",
        format: "uuid",
      },
    },
  },
};