import type { EntityQueryPolicy } from "../../../common/schemas/query.schemas.js";

export const TENANT_QUERY_POLICY: EntityQueryPolicy = {
    searchableFields: [
        "name",
        "code",
    ],

    sortableFields: [
        "id",
        "name",
        "code",
        "subDomain",
        "status",
        "createdAt",
        "updatedAt",
    ],

    filterableFields: {
        name: {
            type: "string",
            operators: [
                "contains",
                "equals",
                "notEquals",
                "startsWith",
                "endsWith",
            ],
        },

        code: {
            type: "string",
            operators: [
                "contains",
                "equals",
                "notEquals",
                "startsWith",
                "endsWith",
            ],
        },

        product_id: {
            column: "tp.product_id",
            type: "string",
            operators: [
                "equals",
                "in",
            ],
        },

        status: {
            type: "string",
            operators: [
                "equals",
                "notEquals",
                "in",
                "notIn",
            ],
        },

        createdAt: {
            type: "date",
            operators: [
                "equals",
                "greaterThan",
                "greaterThanOrEqual",
                "lessThan",
                "lessThanOrEqual",
                "between",
                "before",
                "after",
            ],
        },

        updatedAt: {
            type: "date",
            operators: [
                "equals",
                "greaterThan",
                "greaterThanOrEqual",
                "lessThan",
                "lessThanOrEqual",
                "between",
                "before",
                "after",
            ],
        },
    },

    defaultSortBy: "createdAt",
    defaultSortOrder: "DESC",

    defaultLimit: 20,
    maxLimit: 500,
};