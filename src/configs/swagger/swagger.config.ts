import swaggerJsdoc from "swagger-jsdoc";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const toSwaggerGlob = (relativePath: string): string =>
    path.resolve(__dirname, relativePath).replace(/\\/g, "/");

const swaggerOptions: swaggerJsdoc.Options = {
    definition: {
        openapi: "3.0.3",

        info: {
            title: "CAAS Backend API",
            version: "1.0.0",
            description: "Centralized API documentation for CAAS platform.",
        },

        tags: [
            { name: "Health", description: "Service health endpoints" },
            { name: "Products", description: "Product management" },
            { name: "Modules", description: "Module management" },
            { name: "Feature Catalogs", description: "Feature catalog management" },
        ],

        servers: [
            {
                url: "http://localhost:3000/api/v1",
                description: "Development Server",
            },
            {
                url: "https://api.example.com/api/v1",
                description: "Production Server",
            },
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter your access token",
                },
            },
            parameters: {
                Id: {
                    name: "id",
                    in: "path",
                    required: true,
                    schema: { type: "string", format: "uuid" },
                },
                Page: {
                    name: "page",
                    in: "query",
                    schema: { type: "integer", minimum: 1, default: 1 },
                },
                Limit: {
                    name: "limit",
                    in: "query",
                    schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
                },
                Search: {
                    name: "search",
                    in: "query",
                    schema: { type: "string", maxLength: 200 },
                },
                SortBy: {
                    name: "sortBy",
                    in: "query",
                    schema: { type: "string" },
                },
                SortOrder: {
                    name: "sortOrder",
                    in: "query",
                    schema: { type: "string", enum: ["ASC", "DESC"] },
                },
            },
            responses: {
                ValidationError: {
                    description: "The request failed validation",
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/ApiError" },
                        },
                    },
                },
                NotFound: {
                    description: "The requested resource was not found",
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/ApiError" },
                        },
                    },
                },
            },

            schemas: {
                Pagination: {
                    type: "object",
                    properties: {
                        totalRecord: { type: "integer" },
                        totalPage: { type: "integer" },
                        currentPage: { type: "integer" },
                        perPage: { type: "integer" },
                        nextPage: { type: "boolean" },
                        prevPage: { type: "boolean" },
                    },
                },
                AuditEntity: {
                    type: "object",
                    properties: {
                        id: { type: "string", format: "uuid" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                        deletedAt: { type: "string", format: "date-time", nullable: true },
                        createdBy: { type: "string", format: "uuid", nullable: true },
                        updatedBy: { type: "string", format: "uuid", nullable: true },
                    },
                },
                Product: {
                    allOf: [
                        { $ref: "#/components/schemas/AuditEntity" },
                        {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                code: { type: "string" },
                                subDomain: { type: "string" },
                                description: { type: "string", nullable: true },
                                logo: { type: "string", nullable: true },
                                status: { type: "string", enum: ["active", "inactive", "archived"] },
                                isPublic: { type: "boolean" },
                                settings: { type: "object", additionalProperties: true },
                            },
                        },
                    ],
                },
                Module: {
                    allOf: [
                        { $ref: "#/components/schemas/AuditEntity" },
                        {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                description: { type: "string", nullable: true },
                                routeKey: { type: "string" },
                                icon: { type: "string", nullable: true },
                                status: { type: "string", enum: ["active", "inactive", "archived"] },
                                sortOrder: { type: "integer" },
                                settings: { type: "object", additionalProperties: true },
                            },
                        },
                    ],
                },
                FeatureCatalog: {
                    allOf: [
                        { $ref: "#/components/schemas/AuditEntity" },
                        {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                description: { type: "string", nullable: true },
                                featureType: { type: "string", enum: ["boolean", "limit", "config", "action", "ui"] },
                                features: { type: "object", additionalProperties: true },
                                isSystem: { type: "boolean" },
                                status: { type: "string", enum: ["active", "inactive", "archived"] },
                            },
                        },
                    ],
                },
                ApiError: {
                    type: "object",
                    properties: {
                        success: {
                            type: "boolean",
                            example: false,
                        },
                        statusCode: {
                            type: "integer",
                            example: 400,
                        },
                        error: {
                            type: "object",
                            properties: {
                                code: {
                                    type: "string",
                                    example: "VALIDATION_ERROR",
                                },
                                message: {
                                    type: "string",
                                    example: "Invalid request data.",
                                },
                            },
                        },
                        timestamp: {
                            type: "string",
                            format: "date-time",
                        },
                        path: {
                            type: "string",
                            example: "/api/v1/products",
                        },
                    },
                },
            },
        },
    },

    apis: [
        toSwaggerGlob("../../features/**/*.routes.ts"),
        toSwaggerGlob("../../features/**/*.routes.js"),
        toSwaggerGlob("../../routes/**/*.routes.ts"),
        toSwaggerGlob("../../routes/**/*.routes.js"),
    ],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);