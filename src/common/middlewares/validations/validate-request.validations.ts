import type { RequestHandler } from "express";
import type {
    AnySchema,
    ErrorObject,
    ValidateFunction,
} from "ajv";

import type {
    RequestValidationSchemas,
    RequestValidationSource,
    ValidationErrorDetail,
} from "./validation-type.validations.js";

import ajv from "./ajv.validations.js";
import { parseFullQuery } from "../../utils/query-parser.utils.js";

interface SchemaProperties {
    properties?: Record<string, unknown>;
}

interface CompiledSchemaEntry {
    source: RequestValidationSource;
    schema: AnySchema;
    validator: ValidateFunction;
}

const compiledSchemas = new Map<AnySchema, ValidateFunction>();

function getValidator(schema: AnySchema): ValidateFunction {
    let validator = compiledSchemas.get(schema);

    if (!validator) {
        validator = ajv.compile(schema);
        compiledSchemas.set(schema, validator);
    }

    return validator;
}

function formatValidationErrors(
    errors: ErrorObject[] | null | undefined,
): ValidationErrorDetail[] {
    if (!errors?.length) {
        return [];
    }

    return errors.map((error): ValidationErrorDetail => {
        const field = error.instancePath
            .split("/")
            .filter(Boolean)
            .map((segment) =>
                segment.replace(/~1/g, "/").replace(/~0/g, "~"),
            )
            .join(".");

        const property = error.params as Record<string, unknown>;

        let message: string;

        switch (error.keyword) {
            case "required":
                message = `${String(property.missingProperty)} is required.`;
                break;

            case "type":
                message = `${field || "Field"} must be ${String(property.type)}.`;
                break;

            case "minLength":
                message = `${field} must contain at least ${String(property.limit)} characters.`;
                break;

            case "maxLength":
                message = `${field} must contain at most ${String(property.limit)} characters.`;
                break;

            case "minimum":
                message = `${field} must be greater than or equal to ${String(property.limit)}.`;
                break;

            case "maximum":
                message = `${field} must be less than or equal to ${String(property.limit)}.`;
                break;

            case "exclusiveMinimum":
                message = `${field} must be greater than ${String(property.limit)}.`;
                break;

            case "exclusiveMaximum":
                message = `${field} must be less than ${String(property.limit)}.`;
                break;

            case "format":
                message = `${field} must be a valid ${String(property.format)}.`;
                break;

            case "pattern":
                message = `${field} has an invalid format.`;
                break;

            case "enum":
                message = `${field} must be one of the allowed values.`;
                break;

            case "additionalProperties":
                message = `Unknown field: ${String(property.additionalProperty)}.`;
                break;

            case "minItems":
                message = `${field} must contain at least ${String(property.limit)} items.`;
                break;

            case "maxItems":
                message = `${field} must contain at most ${String(property.limit)} items.`;
                break;

            case "uniqueItems":
                message = `${field} must not contain duplicate items.`;
                break;

            case "const":
                message = `${field} must match the required value.`;
                break;

            case "false schema":
                message = `${field || "Field"} is not allowed.`;
                break;

            case "oneOf":
                message = `${field || "Field"} must match exactly one allowed structure.`;
                break;

            case "anyOf":
                message = `${field || "Field"} does not match any allowed structure.`;
                break;

            case "not":
                message = `${field || "Field"} contains an invalid value.`;
                break;

            case "if":
                message = `${field || "Field"} does not satisfy the required condition.`;
                break;

            default:
                message = error.message ?? "Invalid field.";
                break;
        }

        return {
            field: field || String(property.missingProperty || "request"),
            message,
        };
    });
}

function normalizeQuery(
    rawQuery: Record<string, unknown>,
    schema: AnySchema,
): Record<string, unknown> {
    const schemaProperties = (
        schema as SchemaProperties
    ).properties;

    const normalized = { ...rawQuery };

    // Only normalize queries that use the full query schema.
    if (
        schemaProperties?.page !== undefined &&
        schemaProperties?.limit !== undefined
    ) {
        const parsed = parseFullQuery(rawQuery);

        Object.assign(normalized, parsed);
    }

    return normalized;
}

function createValidationResponse(
    errors: ValidationErrorDetail[],
    req: Parameters<RequestHandler>[0],
    res: Parameters<RequestHandler>[1],
): void {
    res.status(400).json({
        success: false,
        statusCode: 400,
        error: {
            code: "VALIDATION_ERROR",
            message: "Request validation failed.",
            details: errors,
        },
        timestamp: new Date().toISOString(),
        path: req.originalUrl,
    });
}

export function validateRequest(
    schemas: RequestValidationSchemas,
): RequestHandler {
    const validators: CompiledSchemaEntry[] = Object.entries(
        schemas,
    ).map(([source, schema]) => ({
        source: source as RequestValidationSource,
        schema,
        validator: getValidator(schema),
    }));

    return (req, res, next): void => {
        const validationErrors: ValidationErrorDetail[] = [];

        for (const { source, schema, validator } of validators) {
            let data: unknown;

            switch (source) {
                case "body":
                    data = req.body;
                    break;

                case "query":
                    data = req.query;
                    break;

                case "params":
                    data = req.params;
                    break;

                case "headers":
                    data = req.headers;
                    break;

                default:
                    continue;
            }

            // Normalize the full query before AJV validation.
            if (source === "query") {
                try {
                    const normalizedQuery = normalizeQuery(
                        data as Record<string, unknown>,
                        schema,
                    );

                    // Express 5 exposes query as a getter.
                    Object.defineProperty(req, "query", {
                        value: normalizedQuery,
                        writable: true,
                        configurable: true,
                    });

                    data = normalizedQuery;
                } catch (error: unknown) {
                    const message = error instanceof Error
                        ? error.message
                        : "Invalid query parameters.";

                    validationErrors.push({
                        field: "query",
                        message,
                    });

                    continue;
                }
            }

            const isValid = validator(data);

            if (!isValid) {
                validationErrors.push(
                    ...formatValidationErrors(validator.errors),
                );
            }
        }

        if (validationErrors.length > 0) {
            createValidationResponse(
                validationErrors,
                req,
                res,
            );

            return;
        }

        next();
    };
}