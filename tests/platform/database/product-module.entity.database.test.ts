import "reflect-metadata";
import { getMetadataArgsStorage } from "typeorm";
import { describe, expect, it } from "vitest";
import { ProductModule } from "../../../src/features/products/entities/product-module.entities.js";

describe("ProductModule database metadata", () => {
  it("defines the product_modules table and join columns", () => {
    const storage = getMetadataArgsStorage();
    const table = storage.tables.find((entry) => entry.target === ProductModule);
    const columns = storage.columns
      .filter((entry) => entry.target === ProductModule)
      .map((entry) => entry.propertyName);

    expect(table?.name).toBe("product_modules");
    expect(columns).toEqual(expect.arrayContaining([
      "product_id",
      "module_id",
      "sortOrder",
    ]));
  });

  it("defines uniqueness and sort-order constraints", () => {
    const storage = getMetadataArgsStorage();
    const indices = storage.indices
      .filter((entry) => entry.target === ProductModule)
      .map((entry) => entry.name);

    expect(indices).toEqual(expect.arrayContaining([
      "UQ_PRODUCT_MODULES_PRODUCT_MODULE",
      "IDX_PRODUCT_MODULES_SORT_ORDER",
    ]));
  });
});
