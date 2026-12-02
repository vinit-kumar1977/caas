import type { EntityQueryPolicy } from "../../../common/schemas/query.schemas.js";

export const USER_QUERY_POLICY: EntityQueryPolicy = {
    searchableFields: [
        "name",
        "email",
    ],

    sortableFields: [
        "id",
        "email",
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

        email: {
            type: "string",
            operators: [
                "contains",
                "equals",
                "notEquals",
                "startsWith",
                "endsWith",
            ],
        },

        // product_id: {
        //     column: "tp.product_id",
        //     type: "string",
        //     operators: [
        //         "equals",
        //         "in",
        //     ],
        // },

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