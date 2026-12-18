import type { EntityQueryPolicy } from "../../../common/schemas/query.schemas.js";

export const PLATFORM_PERMISSION_QUERY_POLICY: EntityQueryPolicy = {
  searchableFields: ["code", "name", "resource", "action"],
  sortableFields: ["id", "code", "name", "resource", "action", "status", "createdAt", "updatedAt"],
  filterableFields: {
    status: {
      type: "string",
      operators: ["equals", "notEquals", "in", "notIn"],
    },
    resource: {
      type: "string",
      operators: ["contains", "equals", "notEquals", "startsWith"],
    },
    action: {
      type: "string",
      operators: ["contains", "equals", "notEquals", "startsWith"],
    },
    isSystem: {
      type: "boolean",
      operators: ["equals", "notEquals"],
    },
  },
  defaultSortBy: "resource",
  defaultSortOrder: "ASC",
  defaultLimit: 20,
  maxLimit: 500,
};