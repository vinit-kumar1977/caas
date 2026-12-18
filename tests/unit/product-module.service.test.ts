import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import { ProductModuleService } from "../../src/features/products/services/product-module.services.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

describe("ProductModuleService", () => {
  const manager = {} as never;
  let productRepo: {
    findProductById: ReturnType<typeof vi.fn>;
  };
  let repository: {
    findActiveModuleByIds: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    deleteModulesByProductId: ReturnType<typeof vi.fn>;
    getProductModulesByProductId: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager),
    );
    productRepo = {
      findProductById: vi.fn().mockResolvedValue({ id: "product-1" }),
    };
    repository = {
      findActiveModuleByIds: vi.fn().mockResolvedValue([
        { id: "11111111-1111-4111-8111-111111111111" },
        { id: "22222222-2222-4222-8222-222222222222" },
      ]),
      create: vi.fn().mockImplementation((data) => data),
      save: vi.fn().mockImplementation(async (data) => data),
      deleteModulesByProductId: vi.fn().mockResolvedValue(undefined),
      getProductModulesByProductId: vi.fn().mockResolvedValue([]),
    };
  });

  it("creates product modules in sorted order", async () => {
    const service = new ProductModuleService(
      repository as never,
      productRepo as never,
    );
    const result = await service.createProductModule("product-1", {
      moduleIds: [
        "11111111-1111-4111-8111-111111111111",
        "22222222-2222-4222-8222-222222222222",
      ],
    });

    expect(result).toHaveLength(2);
    expect(repository.create).toHaveBeenNthCalledWith(1, expect.objectContaining({
      product_id: "product-1",
      sortOrder: 1,
    }), manager);
    expect(repository.create).toHaveBeenNthCalledWith(2, expect.objectContaining({
      product_id: "product-1",
      sortOrder: 2,
    }), manager);
  });

  it("rejects unknown or inactive modules", async () => {
    repository.findActiveModuleByIds.mockResolvedValue([]);
    const service = new ProductModuleService(repository as never, productRepo as never);

    await expect(service.createProductModule("product-1", {
      moduleIds: ["11111111-1111-4111-8111-111111111111"],
    })).rejects.toMatchObject({
      statusCode: 400,
      message: "One or more module IDs are invalid or inactive.",
    });
  });

  it("rejects creation for an unknown product", async () => {
    productRepo.findProductById.mockResolvedValue(null);
    const service = new ProductModuleService(repository as never, productRepo as never);

    await expect(service.createProductModule("missing", {
      moduleIds: ["11111111-1111-4111-8111-111111111111"],
    })).rejects.toMatchObject({ statusCode: 404, message: "Product not found." });
    expect(repository.findActiveModuleByIds).not.toHaveBeenCalled();
  });

  it("returns modules associated with an existing product", async () => {
    const productModules = [{ id: "product-module-1" }];
    repository.getProductModulesByProductId.mockResolvedValue(productModules);
    const service = new ProductModuleService(repository as never, productRepo as never);

    await expect(service.getProductModule("product-1")).resolves.toBe(productModules);
    expect(repository.getProductModulesByProductId).toHaveBeenCalledWith("product-1");
  });

  it("clears all modules when update receives an empty list", async () => {
    const service = new ProductModuleService(repository as never, productRepo as never);

    await service.updateProductModule("product-1", { moduleIds: [] });

    expect(repository.deleteModulesByProductId).toHaveBeenCalledWith("product-1", manager);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("replaces product modules after validating the requested modules", async () => {
    const service = new ProductModuleService(repository as never, productRepo as never);
    await service.updateProductModule("product-1", {
      moduleIds: [
        "11111111-1111-4111-8111-111111111111",
        "22222222-2222-4222-8222-222222222222",
      ],
    });

    expect(repository.deleteModulesByProductId).toHaveBeenCalledWith("product-1", manager);
    expect(repository.save).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ module_id: "11111111-1111-4111-8111-111111111111", sortOrder: 1 }),
      expect.objectContaining({ module_id: "22222222-2222-4222-8222-222222222222", sortOrder: 2 }),
    ]), manager);
  });

  it("does not delete existing modules when update validation fails", async () => {
    repository.findActiveModuleByIds.mockResolvedValue([]);
    const service = new ProductModuleService(repository as never, productRepo as never);

    await expect(service.updateProductModule("product-1", {
      moduleIds: ["11111111-1111-4111-8111-111111111111"],
    })).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.deleteModulesByProductId).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("rejects a missing product", async () => {
    productRepo.findProductById.mockResolvedValue(null);
    const service = new ProductModuleService(repository as never, productRepo as never);

    await expect(service.getProductModule("missing")).rejects.toBeInstanceOf(AppError);
  });
});
