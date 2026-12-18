export interface ILogin {
    email: string;
    password: string;
    productCode: string;
}

export const loginSchema = {
    $id: "LoginSchema",
    type: "object",
    additionalProperties: false,
    required: ["email", "password","productCode"],
    minProperties: 2,
    maxProperties: 2,

    properties: {
        email: {
            type: "string",
            minLength: 3,
            maxLength: 254,
            format: "email",
            pattern: "^[^\\s]+$"
        },
        productCode: {
            type: "string",
            minLength: 3,
            maxLength: 30,
            pattern: "^[a-z][a-z0-9_]{2,49}$",
        },
        password: {
            type: "string",
            minLength: 1,
            maxLength: 1024
        }
    }
} as const;