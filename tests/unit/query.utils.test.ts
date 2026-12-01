import { describe, expect, it, vi } from "vitest";
import type { ObjectLiteral, SelectQueryBuilder } from "typeorm";
import { AppError } from "../../src/common/errors/app.errors.js";
import {
  applySearchSortFilters,
  paginateQuery,
} from "../../src/common/utils/query.utils.js";
import type {
  EntityQueryPolicy,
  FilterConditionInterface,
  FullQueryInterface,
} from "../../src/common/schemas/query.schemas.js";

const policy: EntityQueryPolicy = {
  searchableFields: ["name", "status"],
  sortableFields: ["id", "name", "createdAt"],
  filterableFields: {
    name: {
      type: "string",
      operators: [
        "contains", "startsWith", "endsWith", "equals", "notEquals",
        "empty", "notEmpty", "in", "notIn", "between",
      ],
    },
    amount: {
      type: "number",
      operators: [
        "equals", "notEquals", "greaterThan", "greaterThanOrEqual",
        "lessThan", "lessThanOrEqual", "before", "after", "between", "in", "notIn",
      ],
    },
    enabled: {
      type: "boolean",
      operators: ["equals", "in", "notIn"],
    },
    createdAt: {
      type: "date",
      operators: [
        "equals", "before", "after", "greaterThan", "between", "in",
      ],
    },
  },
  defaultSortBy: "createdAt",
  defaultSortOrder: "DESC",
  defaultLimit: 10,
  maxLimit: 100,
};

function createBuilder() {
  const methods = {
    andWhere: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    addOrderBy: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    take: vi.fn().mockReturnThis(),
    getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
  };
  return {
    methods,
    queryBuilder: methods as unknown as SelectQueryBuilder<ObjectLiteral>,
  };
}

describe("applySearchSortFilters", () => {
  it("normalizes search, escapes LIKE characters, and applies explicit sorting", async () => {
    const { methods, queryBuilder } = createBuilder();

    await applySearchSortFilters(queryBuilder, "p", {
      search: "  25%_!  ",
      searchField: "name",
      sortBy: "name",
      sortOrder: "ASC",
    }, policy);

    expect(methods.andWhere).toHaveBeenCalledWith(
      "p.name ILIKE :search ESCAPE '!'",
      { search: "%25!%!_!!%" },
    );
    expect(methods.orderBy).toHaveBeenCalledWith("p.name", "ASC");
    expect(methods.addOrderBy).toHaveBeenCalledWith("p.id", "ASC");
  });

  it("searches all allowed fields and omits blank searches", async () => {
    const multiField = createBuilder();
    await applySearchSortFilters(multiField.queryBuilder, "m", { search: "billing" }, policy);
    expect(multiField.methods.andWhere).toHaveBeenCalledWith(
      "(m.name ILIKE :search_0 ESCAPE '!' OR m.status ILIKE :search_1 ESCAPE '!')",
      { search_0: "%billing%", search_1: "%billing%" },
    );

    const blankSearch = createBuilder();
    await applySearchSortFilters(blankSearch.queryBuilder, "m", { search: "  " }, policy);
    expect(blankSearch.methods.andWhere).not.toHaveBeenCalled();
    expect(blankSearch.methods.orderBy).toHaveBeenCalledWith("m.createdAt", "DESC");
  });

  it("rejects a search field without search and fields outside the allowlist", async () => {
    const noSearch = createBuilder();
    await expect(applySearchSortFilters(noSearch.queryBuilder, "p", {
      searchField: "name",
    }, policy)).rejects.toMatchObject({ statusCode: 400 });

    const invalidField = createBuilder();
    await expect(applySearchSortFilters(invalidField.queryBuilder, "p", {
      search: "x",
      searchField: "password",
    }, policy)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Search field "password" is not allowed.',
    });
  });

  it("rejects unsupported sort fields and sort orders", async () => {
    const invalidField = createBuilder();
    await expect(applySearchSortFilters(invalidField.queryBuilder, "p", {
      sortBy: "secret",
    }, policy)).rejects.toMatchObject({ statusCode: 400, message: "Invalid sort field." });

    const invalidOrder = createBuilder();
    await expect(applySearchSortFilters(invalidOrder.queryBuilder, "p", {
      sortOrder: "SIDEWAYS" as "ASC",
    }, policy)).rejects.toMatchObject({ statusCode: 400, message: "Invalid sort order." });
  });

  it.each([
    ["equals", "="],
    ["notEquals", "!="],
    ["greaterThan", ">"],
    ["greaterThanOrEqual", ">="],
    ["lessThan", "<"],
    ["lessThanOrEqual", "<="],
    ["before", "<"],
    ["after", ">"],
  ] as const)("applies the %s comparison operator", async (operator, sqlOperator) => {
    const { methods, queryBuilder } = createBuilder();
    const filter: FilterConditionInterface = {
      field: "amount",
      operator,
      value: "12",
    };

    await applySearchSortFilters(queryBuilder, "p", { filters: [filter] }, policy);

    expect(methods.andWhere).toHaveBeenCalledWith(
      `p.amount ${sqlOperator} :filter_0`,
      { filter_0: 12 },
    );
  });

  it("normalizes boolean and date scalar filters", async () => {
    const booleanBuilder = createBuilder();
    await applySearchSortFilters(booleanBuilder.queryBuilder, "p", {
      filters: [{ field: "enabled", operator: "equals", value: "false" }],
    }, policy);
    expect(booleanBuilder.methods.andWhere).toHaveBeenCalledWith(
      "p.enabled = :filter_0",
      { filter_0: false },
    );

    const dateBuilder = createBuilder();
    await applySearchSortFilters(dateBuilder.queryBuilder, "p", {
      filters: [{ field: "createdAt", operator: "after", value: "2026-01-02" }],
    }, policy);
    const dateParams = dateBuilder.methods.andWhere.mock.calls[0][1] as { filter_0: Date };
    expect(dateParams.filter_0).toBeInstanceOf(Date);
    expect(dateParams.filter_0.toISOString()).toContain("2026-01-02");
  });

  it.each([
    { field: "amount", operator: "equals", value: "NaN" },
    { field: "enabled", operator: "equals", value: "yes" },
    { field: "createdAt", operator: "equals", value: "not-a-date" },
  ] as const)("rejects invalid normalized filter values: $field", async (filter) => {
    const { queryBuilder } = createBuilder();
    await expect(applySearchSortFilters(queryBuilder, "p", {
      filters: [filter as FilterConditionInterface],
    }, policy)).rejects.toBeInstanceOf(AppError);
  });

  it.each([
    ["contains", "%a!%!_!!%"],
    ["startsWith", "a!%!_!!%"],
    ["endsWith", "%a!%!_!!"],
  ] as const)("escapes values for %s", async (operator, expected) => {
    const { methods, queryBuilder } = createBuilder();
    await applySearchSortFilters(queryBuilder, "p", {
      filters: [{
        field: "name",
        operator,
        value: "a%_!",
      }],
    }, policy);

    expect(methods.andWhere).toHaveBeenCalledWith(
      "p.name ILIKE :filter_0 ESCAPE '!'",
      { filter_0: expected },
    );
  });

  it("applies between filters and converts date bounds", async () => {
    const numeric = createBuilder();
    await applySearchSortFilters(numeric.queryBuilder, "p", {
      filters: [{ field: "amount", operator: "between", value: ["2", "8"] }],
    }, policy);
    expect(numeric.methods.andWhere).toHaveBeenCalledWith(
      "p.amount BETWEEN :filter_0_start AND :filter_0_end",
      { filter_0_start: 2, filter_0_end: 8 },
    );

    const dates = createBuilder();
    await applySearchSortFilters(dates.queryBuilder, "p", {
      filters: [{
        field: "createdAt",
        operator: "between",
        value: ["2026-01-01", "2026-02-01"],
      }],
    }, policy);
    const dateBounds = dates.methods.andWhere.mock.calls[0][1] as {
      filter_0_start: Date;
      filter_0_end: Date;
    };
    expect(dateBounds.filter_0_start).toBeInstanceOf(Date);
    expect(dateBounds.filter_0_end).toBeInstanceOf(Date);
  });

  it("uses a policy-defined column for related-field filters", async () => {
    const { methods, queryBuilder } = createBuilder();
    const relatedFieldPolicy: EntityQueryPolicy = {
      ...policy,
      filterableFields: {
        ...policy.filterableFields,
        product_id: {
          column: "tp.product_id",
          type: "string",
          operators: ["equals"],
        },
      },
    };

    await applySearchSortFilters(queryBuilder, "t", {
      filters: [{
        field: "product_id",
        operator: "equals",
        value: "product-1",
      }],
    }, relatedFieldPolicy);

    expect(methods.andWhere).toHaveBeenCalledWith(
      "tp.product_id = :filter_0",
      { filter_0: "product-1" },
    );
  });

  it("applies IN and NOT IN lists and rejects empty lists", async () => {
    const inQuery = createBuilder();
    await applySearchSortFilters(inQuery.queryBuilder, "p", {
      filters: [{ field: "amount", operator: "in", value: ["1", "3"] }],
    }, policy);
    expect(inQuery.methods.andWhere).toHaveBeenCalledWith(
      "p.amount IN (:...filter_0)",
      { filter_0: [1, 3] },
    );

    const notInQuery = createBuilder();
    await applySearchSortFilters(notInQuery.queryBuilder, "p", {
      filters: [{ field: "enabled", operator: "notIn", value: ["true", "false"] }],
    }, policy);
    expect(notInQuery.methods.andWhere).toHaveBeenCalledWith(
      "p.enabled NOT IN (:...filter_0)",
      { filter_0: [true, false] },
    );

    const empty = createBuilder();
    await expect(applySearchSortFilters(empty.queryBuilder, "p", {
      filters: [{ field: "amount", operator: "in", value: [] }],
    }, policy)).rejects.toMatchObject({ statusCode: 400, message: "Invalid filter array." });
  });

  it("applies empty-string filters only to string fields", async () => {
    const empty = createBuilder();
    await applySearchSortFilters(empty.queryBuilder, "p", {
      filters: [{ field: "name", operator: "empty" }],
    }, policy);
    expect(empty.methods.andWhere).toHaveBeenCalledWith("(p.name IS NULL OR p.name = '')");

    const notEmpty = createBuilder();
    await applySearchSortFilters(notEmpty.queryBuilder, "p", {
      filters: [{ field: "name", operator: "notEmpty" }],
    }, policy);
    expect(notEmpty.methods.andWhere).toHaveBeenCalledWith(
      "(p.name IS NOT NULL AND p.name != '')",
    );

    for (const operator of ["empty", "notEmpty"] as const) {
      const invalid = createBuilder();
      const nonStringPolicy: EntityQueryPolicy = {
        ...policy,
        filterableFields: {
          ...policy.filterableFields,
          amount: { type: "number", operators: [operator] },
        },
      };
      await expect(applySearchSortFilters(invalid.queryBuilder, "p", {
        filters: [{ field: "amount", operator }],
      }, nonStringPolicy)).rejects.toMatchObject({ statusCode: 400 });
    }
  });

  it("rejects fields and operators disallowed by the query policy", async () => {
    const invalidField = createBuilder();
    await expect(applySearchSortFilters(invalidField.queryBuilder, "p", {
      filters: [{ field: "unknown", operator: "equals", value: "x" }],
    }, policy)).rejects.toMatchObject({ statusCode: 400 });

    const invalidOperator = createBuilder();
    await expect(applySearchSortFilters(invalidOperator.queryBuilder, "p", {
      filters: [{ field: "amount", operator: "contains", value: "x" }],
    }, policy)).rejects.toMatchObject({ statusCode: 400 });

    const stringOperator = createBuilder();
    const incompatiblePolicy: EntityQueryPolicy = {
      ...policy,
      filterableFields: {
        ...policy.filterableFields,
        amount: { type: "number", operators: ["contains"] },
      },
    };
    await expect(applySearchSortFilters(stringOperator.queryBuilder, "p", {
      filters: [{ field: "amount", operator: "contains", value: "x" }],
    }, incompatiblePolicy)).rejects.toMatchObject({
      statusCode: 400,
      message: "String operator applied to non-string field.",
    });
  });

  it("applies stable sorting when id is available and skips it when already selected", async () => {
    const stable = createBuilder();
    await applySearchSortFilters(stable.queryBuilder, "p", {}, policy);
    expect(stable.methods.addOrderBy).toHaveBeenCalledWith("p.id", "ASC");

    const idPolicy = { ...policy, sortableFields: ["id"], defaultSortBy: "id" };
    const idSort = createBuilder();
    await applySearchSortFilters(idSort.queryBuilder, "p", {}, idPolicy);
    expect(idSort.methods.orderBy).toHaveBeenCalledWith("p.id", "DESC");
    expect(idSort.methods.addOrderBy).not.toHaveBeenCalled();

    const noIdPolicy = { ...policy, sortableFields: ["name"], defaultSortBy: "name" };
    const noId = createBuilder();
    await applySearchSortFilters(noId.queryBuilder, "p", {}, noIdPolicy);
    expect(noId.methods.addOrderBy).not.toHaveBeenCalled();
  });
});

describe("paginateQuery", () => {
  it("applies default pagination and returns metadata", async () => {
    const { methods, queryBuilder } = createBuilder();
    methods.getManyAndCount.mockResolvedValue([[{ id: "one" }], 21]);

    await expect(paginateQuery(queryBuilder, {}, policy)).resolves.toEqual({
      data: [{ id: "one" }],
      pagination: {
        totalRecord: 21,
        totalPage: 3,
        currentPage: 1,
        perPage: 10,
        nextPage: true,
        prevPage: false,
      },
    });
    expect(methods.skip).toHaveBeenCalledWith(0);
    expect(methods.take).toHaveBeenCalledWith(10);
  });

  it("caps limits and computes previous/next page flags", async () => {
    const { methods, queryBuilder } = createBuilder();
    methods.getManyAndCount.mockResolvedValue([[], 300]);

    const result = await paginateQuery(queryBuilder, {
      page: 2,
      limit: 500,
    }, policy);

    expect(methods.skip).toHaveBeenCalledWith(100);
    expect(methods.take).toHaveBeenCalledWith(100);
    expect(result.pagination).toMatchObject({
      totalPage: 3,
      currentPage: 2,
      perPage: 100,
      nextPage: true,
      prevPage: true,
    });
  });

  it.each([
    [{ page: 0 }, "Invalid page."],
    [{ page: Number.MAX_SAFE_INTEGER + 1 }, "Invalid page."],
    [{ limit: 0 }, "Invalid limit."],
    [{ page: Number.MAX_SAFE_INTEGER, limit: 2 }, "Invalid pagination offset."],
  ] as const)("rejects invalid pagination input %j", async (query, message) => {
    const { methods, queryBuilder } = createBuilder();
    await expect(paginateQuery(queryBuilder, query as FullQueryInterface, policy))
      .rejects.toMatchObject({ statusCode: 400, message });
    expect(methods.getManyAndCount).not.toHaveBeenCalled();
  });

  it("marks pages beyond the result range as having no next or previous page", async () => {
    const { queryBuilder } = createBuilder();
    const result = await paginateQuery(queryBuilder, { page: 4, limit: 10 }, policy);

    expect(result.pagination).toMatchObject({
      totalPage: 0,
      currentPage: 4,
      nextPage: false,
      prevPage: false,
    });
  });
});
