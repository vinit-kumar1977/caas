import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import { FeatureCatalog } from "../../src/features/modules/entities/feature-catalog.entities.js";
import { FeatureCatalogStatus, FeatureType } from "../../src/features/modules/enums/module.enums.js";
import type { FeatureCatalogRepository } from "../../src/features/modules/repositories/feature-catalog.repositories.js";
import { FeatureCatalogService } from "../../src/features/modules/services/feature-catalog.services.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

describe("FeatureCatalogService", () => {
  const manager = {} as never;
  let repository: {
    findFeatureCatalogByName: ReturnType<typeof vi.fn>;
    findFeatureCatalogByNameExcludeId: ReturnType<typeof vi.fn>;
    findFeatureCatalogById: ReturnType<typeof vi.fn>;
    findAllFeatureCatalogs: ReturnType<typeof vi.fn>;
    findAllFeatureCatalogsList: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager),
    );
    repository = {
      findFeatureCatalogByName: vi.fn().mockResolvedValue(null),
      findFeatureCatalogByNameExcludeId: vi.fn().mockResolvedValue(null),
      findFeatureCatalogById: vi.fn(),
      findAllFeatureCatalogs: vi.fn(),
      findAllFeatureCatalogsList: vi.fn(),
      create: vi.fn().mockImplementation((data) => data),
      save: vi.fn().mockImplementation(async (data) => data),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
  });

  function createService() {
    return new FeatureCatalogService(repository as unknown as FeatureCatalogRepository);
  }

  it("creates a feature catalog", async () => {
    const service = createService();
    await service.createFeatureCatalog({
      name: "Audit log",
      featureType: FeatureType.BOOLEAN,
      features: { retention: 30 },
    });

    expect(repository.findFeatureCatalogByName).toHaveBeenCalledWith("Audit log", manager);
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Audit log",
      featureType: FeatureType.BOOLEAN,
      description: null,
      features: { retention: 30 },
    }));
    expect(repository.save).toHaveBeenCalled();
  });

  it("rejects duplicate names and invalid statuses", async () => {
    const service = createService();
    repository.findFeatureCatalogByName.mockResolvedValue(new FeatureCatalog());
    await expect(service.createFeatureCatalog({
      name: "Audit log",
      featureType: FeatureType.BOOLEAN,
    })).rejects.toMatchObject({ statusCode: 409 });

    repository.findFeatureCatalogByName.mockResolvedValue(null);
    await expect(service.createFeatureCatalog({
      name: "Audit log",
      featureType: FeatureType.BOOLEAN,
      status: "invalid" as FeatureCatalogStatus,
    })).rejects.toBeInstanceOf(AppError);
  });

  it("delegates paginated catalog reads", async () => {
    const service = createService();
    const query = { search: "audit" } as never;
    const result = { data: [], pagination: { total: 0 } };
    repository.findAllFeatureCatalogs.mockResolvedValue(result);
    repository.findAllFeatureCatalogsList.mockResolvedValue(result);

    await expect(service.getAllFeatureCatalogs(query)).resolves.toBe(result);
    await expect(service.getAllFeatureCatalogsList(query)).resolves.toBe(result);
    expect(repository.findAllFeatureCatalogs).toHaveBeenCalledWith(query);
    expect(repository.findAllFeatureCatalogsList).toHaveBeenCalledWith(query);
  });

  it("gets a catalog by id and rejects missing catalogs", async () => {
    const service = createService();
    const catalog = new FeatureCatalog();
    repository.findFeatureCatalogById.mockResolvedValue(catalog);

    await expect(service.getFeatureCatalogById("catalog-1")).resolves.toBe(catalog);
    repository.findFeatureCatalogById.mockResolvedValue(null);
    await expect(service.getFeatureCatalogById("missing")).rejects.toMatchObject({ statusCode: 409 });
  });

  it("updates catalog fields including explicit false, null, and empty values", async () => {
    const service = createService();
    const catalog = Object.assign(new FeatureCatalog(), {
      name: "Old catalog",
      description: "Old description",
      features: { enabled: true },
      featureType: FeatureType.BOOLEAN,
      isSystem: true,
      status: FeatureCatalogStatus.ACTIVE,
    });
    repository.findFeatureCatalogById.mockResolvedValue(catalog);

    await service.update({
      name: "Updated catalog",
      description: null,
      features: {},
      featureType: FeatureType.CONFIG,
      isSystem: false,
      status: FeatureCatalogStatus.INACTIVE,
    }, "catalog-1");

    expect(catalog).toMatchObject({
      name: "Updated catalog",
      description: null,
      features: {},
      featureType: FeatureType.CONFIG,
      isSystem: false,
      status: FeatureCatalogStatus.INACTIVE,
    });
    expect(repository.save).toHaveBeenCalledWith(catalog, manager);
  });

  it("rejects update conflicts, missing catalogs, and invalid statuses", async () => {
    const service = createService();
    repository.findFeatureCatalogById.mockResolvedValue(null);
    await expect(service.update({ name: "Updated" }, "missing"))
      .rejects.toMatchObject({ statusCode: 409 });

    repository.findFeatureCatalogById.mockResolvedValue(new FeatureCatalog());
    repository.findFeatureCatalogByNameExcludeId.mockResolvedValue(new FeatureCatalog());
    await expect(service.update({ name: "Duplicate" }, "catalog-1"))
      .rejects.toMatchObject({ statusCode: 409 });

    repository.findFeatureCatalogByNameExcludeId.mockResolvedValue(null);
    await expect(service.update({
      name: "Updated",
      status: "invalid" as FeatureCatalogStatus,
    }, "catalog-1")).rejects.toBeInstanceOf(AppError);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("soft-deletes existing catalogs only", async () => {
    const service = createService();
    repository.findFeatureCatalogById.mockResolvedValue(new FeatureCatalog());
    await expect(service.delete("catalog-1")).resolves.toEqual({ affected: 1 });
    expect(repository.delete).toHaveBeenCalledWith("catalog-1");

    repository.findFeatureCatalogById.mockResolvedValue(null);
    await expect(service.delete("missing")).rejects.toMatchObject({ statusCode: 409 });
  });
});
