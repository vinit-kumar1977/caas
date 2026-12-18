import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import type { ProductRepository } from "../../src/features/products/repositories/product.repositories.js";
import { ProductStatus } from "../../src/features/products/enums/product-status.enums.js";
import { Product } from "../../src/features/products/entities/product.entities.js";
import { ProductService } from "../../src/features/products/services/product.services.js";
import { ProductFactory } from "../factories/product.factory.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

describe("ProductService", () => {
  const manager = {} as never;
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
    repository = {
      findProductByCode: vi.fn().mockResolvedValue(null),
      findProductBySubDomain: vi.fn().mockResolvedValue(null),
      findProductById: vi.fn().mockResolvedValue(null),
      findAllProducts: vi.fn(),
      findAllProductsList: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager),
    );
  });

  it("creates a product", async () => {
    const input = ProductFactory.create();
    const product = Object.assign(new Product(), input);
    repository.create.mockReturnValue(product);
    repository.save.mockResolvedValue(product);

    const service = new ProductService(repository as unknown as ProductRepository);
    await expect(service.create(input)).resolves.toBe(product);

    expect(repository.findProductByCode).toHaveBeenCalledWith(input.code, manager);
    expect(repository.findProductBySubDomain).toHaveBeenCalledWith(input.subDomain);
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({
      code: input.code.trim(),
      subDomain: input.subDomain.trim(),
      description: input.description,
    }), manager);
    expect(repository.save).toHaveBeenCalledWith(product, manager);
  });

  it("rejects duplicate product codes", async () => {
    repository.findProductByCode.mockResolvedValue(new Product());

    const service = new ProductService(repository as unknown as ProductRepository);
    await expect(service.create(ProductFactory.create())).rejects.toMatchObject({
      statusCode: 409,
      message: "Product code already exists.",
    });
  });

  it("rejects duplicate product subdomains", async () => {
    repository.findProductBySubDomain.mockResolvedValue(new Product());
    const service = new ProductService(repository as unknown as ProductRepository);

    await expect(service.create(ProductFactory.create())).rejects.toMatchObject({
      statusCode: 409,
      message: "Product sub domain already exists.",
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("rejects invalid status values", async () => {
    const input = ProductFactory.create({
      status: "invalid" as ProductStatus,
    });

    const service = new ProductService(repository as unknown as ProductRepository);
    await expect(service.create(input)).rejects.toBeInstanceOf(AppError);
  });

  it("preserves explicit false, null, and empty update values", async () => {
    const product = Object.assign(new Product(), {
      name: "Old",
      isPublic: true,
      logo: "old.png",
      description: "Old description",
    });
    repository.findProductById = vi.fn().mockResolvedValue(product);
    repository.save = vi.fn().mockImplementation(async (value) => value);

    const service = new ProductService(repository as unknown as ProductRepository);
    await service.update({
      isPublic: false,
      logo: null,
      description: null,
      name: "New",
    }, "product-1");

    expect(product).toMatchObject({
      name: "New",
      isPublic: false,
      logo: null,
      description: null,
    });
  });

  it("returns not-found errors for missing products", async () => {
    repository.findProductById = vi.fn().mockResolvedValue(null);
    const service = new ProductService(repository as unknown as ProductRepository);

    await expect(service.getProductDetail("missing")).rejects.toMatchObject({
      statusCode: 409,
      message: "Product not found.",
    });
  });

  it("delegates product list queries to the repository", async () => {
    const query = { search: "core" } as never;
    const products = { data: [new Product()], pagination: { total: 1 } };
    repository.findAllProducts.mockResolvedValue(products);
    repository.findAllProductsList.mockResolvedValue(products);
    const service = new ProductService(repository as unknown as ProductRepository);

    await expect(service.getAllProducts(query)).resolves.toBe(products);
    await expect(service.getAllProductsList(query)).resolves.toBe(products);
    expect(repository.findAllProducts).toHaveBeenCalledWith(query);
    expect(repository.findAllProductsList).toHaveBeenCalledWith(query);
  });

  it("rejects updates with invalid statuses", async () => {
    repository.findProductById.mockResolvedValue(new Product());
    const service = new ProductService(repository as unknown as ProductRepository);

    await expect(service.update({ status: "invalid" as ProductStatus }, "product-1"))
      .rejects.toBeInstanceOf(AppError);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("soft-deletes an existing product", async () => {
    repository.findProductById.mockResolvedValue(new Product());
    repository.delete.mockResolvedValue({ affected: 1 });
    const service = new ProductService(repository as unknown as ProductRepository);

    await expect(service.delete("product-1")).resolves.toEqual({ affected: 1 });
    expect(repository.delete).toHaveBeenCalledWith("product-1");
  });

  it("does not delete a missing product", async () => {
    const service = new ProductService(repository as unknown as ProductRepository);

    await expect(service.delete("missing")).rejects.toMatchObject({ statusCode: 409 });
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
