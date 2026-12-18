import type { AnySchema } from "ajv";
import { UserStatus } from "../../users/enums/user.enums.js";

export interface ICreatePlatformUser {
  email: string;
  name: string;
  password: string;
  isSuperUser?: boolean;
  status?: UserStatus;
  phoneNumber?: string | null;
  profile?: string | null;
}

export interface IUpdatePlatformUser {
  name?: string;
  status?: UserStatus;
  isSuperUser?: boolean;
  phoneNumber?: string | null;
  profile?: string | null;
}

export interface IAcceptSuperUserInvitation {
  token: string;
  password: string;
}

const emailSchema = {
  type: "string",
  minLength: 5,
  maxLength: 254,
  format: "email",
  pattern: "^[^\\s,;]+$",
} as const;

const nameSchema = {
  type: "string",
  minLength: 2,
  maxLength: 100,
  pattern: "^(?=.*\\S)[^\\u0000-\\u001F\\u007F]+$",
} as const;

const passwordSchema = {
  type: "string",
  minLength: 12,
  maxLength: 128,
  pattern: "^[^\\u0000-\\u001F\\u007F]+$",
} as const;

const invitationPasswordSchema = {
  type: "string",
  minLength: 8,
  maxLength: 128,
  pattern: "^[^\\u0000-\\u001F\\u007F]+$",
} as const;

const statusSchema = {
  type: "string",
  enum: Object.values(UserStatus),
} as const;

const phoneSchema = {
  type: ["string", "null"],
  maxLength: 16,
  pattern: "^\\+[1-9][0-9]{7,14}$",
} as const;

const profileSchema = {
  type: ["string", "null"],
  minLength: 1,
  maxLength: 2048,
} as const;

export const createPlatformUserSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  required: ["email", "name", "password"],
  properties: {
    email: emailSchema,
    name: nameSchema,
    password: passwordSchema,
    isSuperUser: { type: "boolean" },
    status: statusSchema,
    phoneNumber: phoneSchema,
    profile: profileSchema,
  },
};

export const updatePlatformUserSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    name: nameSchema,
    status: statusSchema,
    isSuperUser: { type: "boolean" },
    phoneNumber: phoneSchema,
    profile: profileSchema,
  },
};

export const acceptSuperUserInvitationSchema: AnySchema = {
  type: "object",
  additionalProperties: false,
  required: ["token", "password"],
  properties: {
    token: {
      type: "string",
      minLength: 64,
      maxLength: 64,
      pattern: "^[a-f0-9]{64}$",
    },
    password: invitationPasswordSchema,
  },
};
