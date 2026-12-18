import { AnySchema } from "ajv";
import { UserStatus } from "../enums/user.enums.js";

export interface ICreateUser {
    email: string;
    name: string;
    password: string;
    status?: UserStatus;
    phoneNumber?: string | null;
    profile?: string | null;
}

export interface IUpdateUser {
    name?: string;
    status?: UserStatus;
    phoneNumber?: string | null;
    profile?: string | null;
}


export const userSchemaProperties = {

    email: {
        type: "string",
        minLength: 5,
        maxLength: 254,
        format: "email",
        pattern: "^[^\\s,;]+$",
    },

    name: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        pattern: "^(?=.*\\S)[^\\u0000-\\u001F\\u007F]+$",
    },

    password: {
        type: "string",
        minLength: 12,
        maxLength: 128,
        pattern: "^[^\\u0000-\\u001F\\u007F]+$",
    },

    phoneNumber: {
        type: ["string", "null"],
        maxLength: 16,
        pattern: "^\\+[1-9][0-9]{7,14}$",
    },

    profile: {
        type: ["string", "null"],
        minLength: 1,
        maxLength: 2048,
    },
    status: {
        type: "string",
        enum: Object.values(UserStatus),
    },
};

export const createUserSchema: AnySchema = {
    type: "object",

    additionalProperties: false,
    required: [
        "email",
        "name",
        "password",
    ],
    properties: userSchemaProperties,
};

export const updateUserSchema: AnySchema = {
    type: "object",
    additionalProperties: false,
    minProperties: 1,

    properties: {
        name: userSchemaProperties.name,
        phoneNumber: userSchemaProperties.phoneNumber,
        profile: userSchemaProperties.profile,
        status: userSchemaProperties.status,
    },
};
