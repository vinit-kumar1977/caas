import type { EntityQueryPolicy } from "../../../common/schemas/query.schemas.js";

export const PLATFORM_ROLE_QUERY_POLICY: EntityQueryPolicy = {
  searchableFields: ["code", "name"],
  sortableFields: ["id", "code", "name", "status", "createdAt", "updatedAt"],
  filterableFields: {
    status: {
      type: "string",
      operators: ["equals", "notEquals", "in", "notIn"],
    },
    isSystem: {
      type: "boolean",
      operators: ["equals", "notEquals"],
    },
    createdAt: {
      type: "date",
      operators: ["equals", "greaterThan", "greaterThanOrEqual", "lessThan", "lessThanOrEqual", "between", "before", "after"],
    },
  },
  defaultSortBy: "createdAt",
  defaultSortOrder: "DESC",
  defaultLimit: 20,
  maxLimit: 500,
};