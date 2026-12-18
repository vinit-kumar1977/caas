
import type { JSONSchemaType } from "ajv";

export interface IAuthentication {
    email: string;
    productCode: string;
    password: string;
    location?: string;
    deviceFingerprint?: string;
}

export const authenticationSchema: JSONSchemaType<IAuthentication> = {
    type: "object",

    properties: {
        email: {
            type: "string",
            format: "email",
            minLength: 6,
            maxLength: 254,
            pattern: "^[^\\s<>]+@[^\\s<>]+\\.[^\\s<>]+$"
        },

        productCode: {
            type: "string",
            minLength: 2,
            maxLength: 30,
            pattern: "^[a-z][a-z0-9_]{2,49}$"
        },

        password: {
            type: "string",
            minLength: 8,
            maxLength: 128
        },

        location: {
            type: "string",
            nullable: true,
            maxLength: 100
        },

        deviceFingerprint: {
            type: "string",
            nullable: true,
            minLength: 1,
            maxLength: 512
        }
    },

    required: [
        "email",
        "productCode",
        "password"
    ],

    additionalProperties: false
};
