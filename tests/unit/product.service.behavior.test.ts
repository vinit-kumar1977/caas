import { beforeEach, describe, expect, it, vi } from "vitest";
import { Product } from "../../src/features/products/entities/product.entities.js";
import type { ProductRepository } from "../../src/features/products/repositories/product.repositories.js";
import { ProductService } from "../../src/features/products/services/product.services.js";
import type { ICreateProduct } from "../../src/features/products/validations/product.validations.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

describe("ProductService behavior", () => {
  let repository: {
    findProductByCode: ReturnType<typeof vi.fn>;
    findProductBySubDomain: ReturnType<typeof vi.fn>;
    findProductById: ReturnType<typeof vi.fn>;
    findAllProducts: ReturnType<typeof vi.fn>;
    findAllProductsList: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mocks.transaction.mockImplementation(
      async (callback: (manager: never) => Promise<unknown>) => callback({} as never),
    );
    repository = {
      findProductByCode: vi.fn().mockResolvedValue(null),
      findProductBySubDomain: vi.fn().mockResolvedValue(null),
      findProductById: vi.fn(),
      findAllProducts: vi.fn(),
      findAllProductsList: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };
  });

  it("rejects duplicate subdomains without creating a product", async () => {
    repository.findProductBySubDomain.mockResolvedValue(new Product());
    const service = new ProductService(repository as unknown as ProductRepository);
    const productData: ICreateProduct = {
      name: "Core Platform",
      code: "core_platform",
      subDomain: "core-platform",
    };

    await expect(service.create(productData)).rejects.toMatchObject({
      statusCode: 409,
      message: "Product sub domain already exists.",
    });
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("passes queries and repository results through for both list methods", async () => {
    const service = new ProductService(repository as unknown as ProductRepository);
    const query = { search: "core" } as never;
    const result = { data: [new Product()], pagination: { total: 1 } };
    repository.findAllProducts.mockResolvedValue(result);
    repository.findAllProductsList.mockResolvedValue(result);

    await expect(service.getAllProducts(query)).resolves.toBe(result);
    await expect(service.getAllProductsList(query)).resolves.toBe(result);
    expect(repository.findAllProducts).toHaveBeenCalledWith(query);
    expect(repository.findAllProductsList).toHaveBeenCalledWith(query);
  });

  it("deletes only an existing product", async () => {
    const service = new ProductService(repository as unknown as ProductRepository);
    repository.findProductById.mockResolvedValue(new Product());
    repository.delete.mockResolvedValue({ affected: 1 });

    await expect(service.delete("product-1")).resolves.toEqual({ affected: 1 });
    expect(repository.delete).toHaveBeenCalledWith("product-1");

    repository.findProductById.mockResolvedValue(null);
    await expect(service.delete("missing")).rejects.toMatchObject({ statusCode: 409 });
    expect(repository.delete).toHaveBeenCalledTimes(1);
  });
});
