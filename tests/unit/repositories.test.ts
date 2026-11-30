import { beforeEach, describe, expect, it, vi } from "vitest";
import { Module } from "../../src/features/modules/entities/module.entities.js";
import { ModuleFeature } from "../../src/features/modules/entities/module-feature.entities.js";
import { FeatureCatalog } from "../../src/features/modules/entities/feature-catalog.entities.js";
import { FeatureCatalogRepository } from "../../src/features/modules/repositories/feature-catalog.repositories.js";
import { ModuleRepository } from "../../src/features/modules/repositories/module.repositories.js";
import { Product } from "../../src/features/products/entities/product.entities.js";
import { ProductModule } from "../../src/features/products/entities/product-module.entities.js";
import { ProductModuleRepository } from "../../src/features/products/repositories/product-module.repositories.js";
import { ProductRepository } from "../../src/features/products/repositories/product.repositories.js";
import { TenantProduct } from "../../src/features/tenants/entities/tenant-product.entities.js";
import { TenantRepository } from "../../src/features/tenants/repositories/tenant.repositories.js";
import type { FullQueryInterface } from "../../src/common/schemas/query.schemas.js";

const mocks = vi.hoisted(() => ({
  getRepository: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    getRepository: mocks.getRepository,
  },
}));

function createRepositoryMock() {
  const queryBuilder = {
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    innerJoinAndSelect: vi.fn().mockReturnThis(),
    leftJoinAndSelect: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    distinct: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    addOrderBy: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    take: vi.fn().mockReturnThis(),
    getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    getMany: vi.fn().mockResolvedValue([]),
  };
  const repository = {
    findOneBy: vi.fn().mockResolvedValue(null),
    find: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockImplementation((data) => data),
    save: vi.fn().mockImplementation(async (data) => data),
    insert: vi.fn().mockResolvedValue({ identifiers: [] }),
    softDelete: vi.fn().mockResolvedValue({ affected: 1 }),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
    createQueryBuilder: vi.fn().mockReturnValue(queryBuilder),
  };
  return { repository, queryBuilder };
}

describe("ProductRepository", () => {
  let store: ReturnType<typeof createRepositoryMock>;
  let repository: ProductRepository;

  beforeEach(() => {
    store = createRepositoryMock();
    mocks.getRepository.mockReturnValue(store.repository);
    repository = new ProductRepository();
  });

  it("queries active products by unique fields and id", async () => {
    await repository.findProductByCode("core");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: "core" }),
    );
    await repository.findProductByCodeExcludeId("core", "product-1");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: "core", id: expect.any(Object) }),
    );
    await repository.findProductBySubDomain("core");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ subDomain: "core" }),
    );
    await repository.findProductById("product-1");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "product-1" }),
    );
  });

  it("builds product list queries and exposes persistence methods", async () => {
    const query = { page: 2, limit: 5 } as never;
    await repository.findAllProducts(query);
    expect(store.repository.createQueryBuilder).toHaveBeenCalledWith("p");
    expect(store.queryBuilder.where).toHaveBeenCalledWith("p.deletedAt IS NULL");
    expect(store.queryBuilder.skip).toHaveBeenCalledWith(5);
    expect(store.queryBuilder.take).toHaveBeenCalledWith(5);

    await repository.findAllProductsList({});
    expect(store.queryBuilder.andWhere).toHaveBeenCalledWith(
      "p.status = :status",
      { status: "active" },
    );
    expect(store.queryBuilder.select).toHaveBeenCalledWith([
      "p.id", "p.name", "p.code", "p.logo",
    ]);

    const data = new Product();
    expect(repository.create(data)).toBe(data);
    await repository.save(data);
    await repository.delete("product-1");
    expect(store.repository.save).toHaveBeenCalledWith(data);
    expect(store.repository.softDelete).toHaveBeenCalledWith("product-1");
    expect(repository.createQueryBuilder("custom")).toBe(store.queryBuilder);
  });

  it("propagates invalid search fields from product list queries", async () => {
    const query: FullQueryInterface = {
      search: "term",
      searchField: "secret",
    };

    await expect(repository.findAllProducts(query)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Search field "secret" is not allowed.',
    });
    await expect(repository.findAllProductsList(query)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Search field "secret" is not allowed.',
    });
  });
});

describe("ModuleRepository", () => {
  let store: ReturnType<typeof createRepositoryMock>;
  let featureStore: ReturnType<typeof createRepositoryMock>;
  let repository: ModuleRepository;

  beforeEach(() => {
    store = createRepositoryMock();
    featureStore = createRepositoryMock();
    mocks.getRepository.mockImplementation((entity: unknown) =>
      entity === ModuleFeature ? featureStore.repository : store.repository,
    );
    repository = new ModuleRepository();
  });

  it("queries modules by route key and id", async () => {
    await repository.findModuleByRouteKey("billing");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ routeKey: "billing" }),
    );
    await repository.findModuleByRouteKeyExcludeId("billing", "module-1");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ routeKey: "billing", id: expect.any(Object) }),
    );
    await repository.findModuleById("module-1");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "module-1" }),
    );
  });

  it("builds module lists and delegates module persistence", async () => {
    const query = { page: 1, limit: 5 } as never;
    await repository.findAllModules(query);
    await repository.findAllModulesList(query);
    expect(store.queryBuilder.where).toHaveBeenCalledWith("m.deletedAt IS NULL");
    expect(store.queryBuilder.andWhere).toHaveBeenCalledWith(
      "m.status = :status",
      { status: "active" },
    );
    expect(store.queryBuilder.select).toHaveBeenCalledWith([
      "m.id", "m.name", "m.icon", "m.route_key",
    ]);

    const module = new Module();
    expect(await repository.create(module)).toBe(module);
    await repository.save(module);
    await repository.delete("module-1");
    expect(store.repository.save).toHaveBeenCalledWith(module);
    expect(store.repository.softDelete).toHaveBeenCalledWith("module-1");
  });

  it("propagates invalid search fields from module list queries", async () => {
    const query: FullQueryInterface = {
      search: "term",
      searchField: "secret",
    };

    await expect(repository.findAllModules(query)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Search field "secret" is not allowed.',
    });
    await expect(repository.findAllModulesList(query)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Search field "secret" is not allowed.',
    });
  });

  it("creates, reads, saves, and removes module-feature links", async () => {
    const link = new ModuleFeature();
    expect(await repository.createModuleFeature(link)).toBe(link);
    await repository.saveModuleFeatures([link]);
    await repository.getModuleFeaturesByModuleId("module-1");
    await repository.removeModuleFeaturesByModuleId("module-1");

    expect(featureStore.repository.create).toHaveBeenCalledWith(link);
    expect(featureStore.repository.save).toHaveBeenCalledWith([link]);
    expect(featureStore.queryBuilder.where).toHaveBeenCalledWith(
      "mf.moduleId = :moduleId",
      { moduleId: "module-1" },
    );
    expect(featureStore.repository.delete).toHaveBeenCalledWith({ moduleId: "module-1" });
  });
});

describe("FeatureCatalogRepository", () => {
  let store: ReturnType<typeof createRepositoryMock>;
  let repository: FeatureCatalogRepository;

  beforeEach(() => {
    store = createRepositoryMock();
    mocks.getRepository.mockReturnValue(store.repository);
    repository = new FeatureCatalogRepository();
  });

  it("queries catalogs by name and id", async () => {
    await repository.findFeatureCatalogByName("Audit log");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Audit log" }),
    );
    await repository.findFeatureCatalogByNameExcludeId("Audit log", "feature-1");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Audit log", id: expect.any(Object) }),
    );
    await repository.findFeatureCatalogById("feature-1");
    expect(store.repository.findOneBy).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "feature-1" }),
    );
  });

  it("builds catalog lists and delegates persistence", async () => {
    const query = { page: 1, limit: 5 } as never;
    await repository.findAllFeatureCatalogs(query);
    await repository.findAllFeatureCatalogsList(query);
    expect(store.queryBuilder.where).toHaveBeenCalledWith("fc.deletedAt IS NULL");
    expect(store.queryBuilder.andWhere).toHaveBeenCalledWith(
      "fc.status = :status",
      { status: "active" },
    );
    expect(store.queryBuilder.select).toHaveBeenCalledWith([
      "fc.id", "fc.name", "fc.featureType", "fc.features",
    ]);

    const catalog = new FeatureCatalog();
    expect(await repository.create(catalog)).toBe(catalog);
    await repository.save(catalog);
    await repository.delete("feature-1");
    expect(store.repository.save).toHaveBeenCalledWith(catalog);
    expect(store.repository.softDelete).toHaveBeenCalledWith("feature-1");
  });

  it("returns active catalogs by a set of ids", async () => {
    await repository.getFeatureCatalogByIds(["feature-1"]);

    expect(store.queryBuilder.where).toHaveBeenCalledWith(
      "fc.id IN (:...featureIds)",
      { featureIds: ["feature-1"] },
    );
    expect(store.queryBuilder.andWhere).toHaveBeenCalledWith("fc.deletedAt IS NULL");
    expect(store.queryBuilder.andWhere).toHaveBeenCalledWith(
      "fc.status = :status",
      { status: "active" },
    );
  });
});

describe("ProductModuleRepository", () => {
  let store: ReturnType<typeof createRepositoryMock>;
  let moduleStore: ReturnType<typeof createRepositoryMock>;
  let repository: ProductModuleRepository;

  beforeEach(() => {
    store = createRepositoryMock();
    moduleStore = createRepositoryMock();
    mocks.getRepository.mockImplementation((entity: unknown) =>
      entity === Module ? moduleStore.repository : store.repository,
    );
    repository = new ProductModuleRepository();
  });

  it("finds active modules and persists product-module links", async () => {
    await repository.findActiveModuleByIds(["module-1"]);
    expect(moduleStore.repository.find).toHaveBeenCalledWith({
      where: expect.objectContaining({
        status: "active",
        deletedAt: expect.any(Object),
      }),
    });

    const link = Object.assign(new ProductModule(), {
      product_id: "product-1",
      module_id: "module-1",
      sortOrder: 1,
    });
    expect(repository.create(link)).toBe(link);
    await repository.save([link]);
    await repository.deleteModulesByProductId("product-1");
    expect(store.repository.insert).toHaveBeenCalledWith([link]);
    expect(store.repository.delete).toHaveBeenCalledWith({ product_id: "product-1" });
  });

  it("loads product-module links with active relations and ordering", async () => {
    await repository.getProductModulesByProductId("product-1");

    expect(store.queryBuilder.innerJoinAndSelect).toHaveBeenCalledTimes(2);
    expect(store.queryBuilder.where).toHaveBeenCalledWith(
      "pm.product_id = :productId",
      { productId: "product-1" },
    );
    expect(store.queryBuilder.orderBy).toHaveBeenCalledWith("pm.sortOrder", "ASC");
    expect(store.queryBuilder.addOrderBy).toHaveBeenCalledWith("pm.createdAt", "ASC");
    expect(store.queryBuilder.getMany).toHaveBeenCalled();
  });
});

describe("TenantRepository", () => {
  let store: ReturnType<typeof createRepositoryMock>;
  let repository: TenantRepository;

  beforeEach(() => {
    store = createRepositoryMock();
    mocks.getRepository.mockReturnValue(store.repository);
    repository = new TenantRepository();
  });

  it("filters tenant lists by associated product IDs", async () => {
    const query: FullQueryInterface = {
      sortBy: "subDomain",
      sortOrder: "ASC",
      filters: [{
        field: "product_id",
        operator: "equals",
        value: "product-1",
      }],
    };

    await repository.findAllTenants(query);
    await repository.findAllTenantsList(query);

    expect(store.queryBuilder.innerJoin).toHaveBeenCalledWith(
      TenantProduct,
      "tp",
      "tp.tenant_id = p.id",
    );
    expect(store.queryBuilder.distinct).toHaveBeenCalledWith(true);
    expect(store.queryBuilder.andWhere).toHaveBeenCalledWith(
      "tp.product_id = :filter_0",
      { filter_0: "product-1" },
    );
    expect(store.queryBuilder.orderBy).toHaveBeenCalledWith("p.subDomain", "ASC");
    expect(store.queryBuilder.select).toHaveBeenCalledWith([
      "p.id", "p.name", "p.code", "p.logo",
    ]);
  });
});
