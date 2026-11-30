import type { Router } from "express";
import swaggerJsdoc from "swagger-jsdoc";
import path from "node:path";
import { fileURLToPath } from "node:url";
import apiRouter from "../../routes/index.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const toSwaggerGlob = (relativePath: string): string =>
    path.resolve(__dirname, relativePath).replace(/\\/g, "/");

const swaggerOptions: swaggerJsdoc.Options = {
    definition: {
        openapi: "3.0.3",

        info: {
            title: "CAAS API Collections",
            version: "1.0.0",
            description: "Centralized API documentation for CAAS platform.",
        },

        // tags: [
        //     { name: "Health", description: "Service health endpoints" },
        //     { name: "Products", description: "Product management" },
        //     { name: "Modules", description: "Module management" },
        //     { name: "Feature Catalogs", description: "Feature catalog management" },
        // ],

        servers: [
            {
                url: "/api/v1",
                description: "Current server",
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

        },
    },

    apis: [
        toSwaggerGlob("../../features/**/*.routes.ts"),
        toSwaggerGlob("../../features/**/*.routes.js"),
        toSwaggerGlob("../../routes/**/*.routes.ts"),
        toSwaggerGlob("../../routes/**/*.routes.js"),
    ],
};

interface RouteLayer {
    rawPath?: unknown;
    handle?: unknown;
    route?: {
        path?: unknown;
        methods?: unknown;
    };
}

interface RouterStack {
    stack?: unknown;
}

interface OpenApiSpec {
    paths?: Record<string, Record<string, unknown>>;
    servers?: Array<{ url: string; description?: string }>;
    tags?: Array<{ name: string; description?: string }>;
}

const routeMethods = [
    "get",
    "post",
    "put",
    "patch",
    "delete",
    "options",
    "head",
] as const;

function strings(value: unknown): string[] {
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) {
        return value.filter((item): item is string => typeof item === "string");
    }
    return [];
}

function routerLayers(value: unknown): RouteLayer[] {
    if (
        (typeof value !== "object" && typeof value !== "function") ||
        value === null
    ) {
        return [];
    }

    const stack = (value as RouterStack).stack;
    return Array.isArray(stack) ? stack as RouteLayer[] : [];
}

function joinPaths(prefix: string, segment: string): string {
    const parts = `${prefix}/${segment}`.split("/").filter(Boolean);
    return `/${parts.join("/")}`;
}

function openApiPath(pathname: string): string {
    const versionedPath = pathname.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
    if (versionedPath === "/v1") return "/";
    return versionedPath.startsWith("/v1/")
        ? versionedPath.slice(3)
        : versionedPath;
}

function routeTag(pathname: string): string {
    const resource = pathname.split("/").filter(Boolean)[0] ?? "API";
    return resource
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function collectRoutes(router: Router): Array<{ path: string; method: string }> {
    const discovered: Array<{ path: string; method: string }> = [];

    const visit = (current: unknown, prefix: string): void => {
        for (const layer of routerLayers(current)) {
            if (layer.route) {
                const methods =
                    typeof layer.route.methods === "object" &&
                    layer.route.methods !== null
                        ? layer.route.methods as Record<string, unknown>
                        : {};

                for (const routePath of strings(layer.route.path)) {
                    const fullPath = joinPaths(prefix, routePath);
                    const pathname = openApiPath(fullPath);
                    if (pathname === "/docs.json") continue;

                    for (const method of routeMethods) {
                        if (methods[method]) {
                            discovered.push({
                                path: pathname,
                                method,
                            });
                        }
                    }
                }
                continue;
            }

            for (const mountPath of strings(layer.rawPath)) {
                visit(layer.handle, joinPaths(prefix, mountPath));
            }
        }
    };

    visit(router, "");
    return discovered;
}

function createOperation(
    method: string,
    pathname: string,
    tag: string,
): Record<string, unknown> {
    const pathParameters = [...pathname.matchAll(/\{([^}]+)\}/g)].map(
        ([, name]) => ({
            name,
            in: "path",
            required: true,
            schema: {
                type: "string",
                ...(name.toLowerCase() === "id" ? { format: "uuid" } : {}),
            },
        }),
    );
    const isList = method === "get" && pathParameters.length === 0 && pathname !== "/health";
    const parameters = [
        ...pathParameters,
        ...(isList
            ? [
                { $ref: "#/components/parameters/Page" },
                { $ref: "#/components/parameters/Limit" },
                { $ref: "#/components/parameters/Search" },
                { $ref: "#/components/parameters/SortBy" },
                { $ref: "#/components/parameters/SortOrder" },
            ]
            : []),
    ];
    const isMutation = ["post", "put", "patch"].includes(method);
    const successCode = method === "post" ? "201" : "200";

    return {
        tags: [tag],
        summary: `${method.toUpperCase()} ${pathname}`,
        operationId: `${method}_${pathname}`.replace(/[^A-Za-z0-9]+/g, "_"),
        ...(parameters.length > 0 ? { parameters } : {}),
        ...(isMutation
            ? {
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                additionalProperties: true,
                            },
                        },
                    },
                },
            }
            : {}),
        responses: {
            [successCode]: {
                description: method === "post" ? "Resource created" : "Request succeeded",
            },
            "400": { description: "The request is invalid" },
            ...(pathParameters.length > 0
                ? { "404": { description: "The resource was not found" } }
                : {}),
        },
    };
}

export function createSwaggerSpec(
    router: Router = apiRouter,
    serverUrl?: string,
) {
    const spec = swaggerJsdoc(swaggerOptions) as OpenApiSpec;
    const paths = spec.paths ?? {};
    const tags = spec.tags ?? [];

    if (serverUrl) {
        spec.servers = [{ url: serverUrl, description: "Current server" }];
    }

    for (const { path: pathname, method } of collectRoutes(router)) {
        const tag = routeTag(pathname);
        const pathItem = paths[pathname] ?? {};
        const currentOperation = pathItem[method];

        pathItem[method] = {
            ...createOperation(method, pathname, tag),
            ...(typeof currentOperation === "object" && currentOperation !== null
                ? currentOperation
                : {}),
        };
        paths[pathname] = pathItem;

        if (!tags.some((item) => item.name === tag)) {
            tags.push({ name: tag });
        }
    }

    spec.paths = paths;
    spec.tags = tags;
    return spec;
}

export const swaggerSpec = createSwaggerSpec();