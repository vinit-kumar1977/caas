import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../../src/common/errors/app.errors.js";
import { Module } from "../../src/features/modules/entities/module.entities.js";
import { ModuleStatus } from "../../src/features/modules/enums/module.enums.js";
import type { FeatureCatalogRepository } from "../../src/features/modules/repositories/feature-catalog.repositories.js";
import type { ModuleRepository } from "../../src/features/modules/repositories/module.repositories.js";
import { ModuleService } from "../../src/features/modules/services/module.services.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

describe("ModuleService", () => {
  const manager = {} as never;
  let repository: {
    findModuleByRouteKey: ReturnType<typeof vi.fn>;
    findModuleByRouteKeyExcludeId: ReturnType<typeof vi.fn>;
    findModuleByCode: ReturnType<typeof vi.fn>;
    findModuleByCodeExcludeId: ReturnType<typeof vi.fn>;
    findModuleById: ReturnType<typeof vi.fn>;
    findAllModules: ReturnType<typeof vi.fn>;
    findAllModulesList: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    createModuleFeature: ReturnType<typeof vi.fn>;
    saveModuleFeatures: ReturnType<typeof vi.fn>;
    getModuleFeaturesByModuleId: ReturnType<typeof vi.fn>;
    removeModuleFeaturesByModuleId: ReturnType<typeof vi.fn>;
  };
  let featureCatalogRepository: {
    getFeatureCatalogByIds: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager),
    );
    repository = {
      findModuleByRouteKey: vi.fn().mockResolvedValue(null),
      findModuleByRouteKeyExcludeId: vi.fn().mockResolvedValue(null),
      findModuleByCode: vi.fn().mockResolvedValue(null),
      findModuleByCodeExcludeId: vi.fn().mockResolvedValue(null),
      findModuleById: vi.fn(),
      findAllModules: vi.fn(),
      findAllModulesList: vi.fn(),
      create: vi.fn().mockImplementation((data) => data),
      save: vi.fn().mockImplementation(async (data) => data),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
      createModuleFeature: vi.fn().mockImplementation((data) => data),
      saveModuleFeatures: vi.fn().mockImplementation(async (data) => data),
      getModuleFeaturesByModuleId: vi.fn().mockResolvedValue([]),
      removeModuleFeaturesByModuleId: vi.fn().mockResolvedValue(undefined),
    };
    featureCatalogRepository = {
      getFeatureCatalogByIds: vi.fn().mockResolvedValue([
        { id: "feature-1" },
        { id: "feature-2" },
      ]),
    };
  });

  function createService() {
    return new ModuleService(
      repository as unknown as ModuleRepository,
      featureCatalogRepository as unknown as FeatureCatalogRepository,
    );
  }

  it("creates a module with normalized optional fields", async () => {
    const service = createService();
    const data = {
      name: "Billing",
      code: "billing",
      routeKey: "billing",
      description: null,
      status: ModuleStatus.ACTIVE,
    };

    await service.createModule(data);

    expect(repository.findModuleByRouteKey).toHaveBeenCalledWith("billing", manager);
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({
      name: "Billing",
      code: "billing",
      description: null,
      routeKey: "billing",
    }));
    expect(repository.save).toHaveBeenCalled();
  });

  it("rejects duplicate route keys and invalid statuses", async () => {
    const service = createService();
    repository.findModuleByRouteKey.mockResolvedValue(new Module());
    await expect(service.createModule({
      name: "Billing",
      code: "billing",
      routeKey: "billing",
    }))
      .rejects.toMatchObject({ statusCode: 409 });

    repository.findModuleByRouteKey.mockResolvedValue(null);
    await expect(service.createModule({
      name: "Billing",
      code: "billing",
      routeKey: "billing",
      status: "invalid" as ModuleStatus,
    })).rejects.toBeInstanceOf(AppError);
  });

  it("delegates paginated and list queries", async () => {
    const service = createService();
    const query = { search: "billing" } as never;
    const result = { data: [], pagination: { total: 0 } };
    repository.findAllModules.mockResolvedValue(result);
    repository.findAllModulesList.mockResolvedValue(result);

    await expect(service.getAllModules(query)).resolves.toBe(result);
    await expect(service.getAllProductsList(query)).resolves.toBe(result);
    expect(repository.findAllModules).toHaveBeenCalledWith(query);
    expect(repository.findAllModulesList).toHaveBeenCalledWith(query);
  });

  it("gets a module by id and rejects missing modules", async () => {
    const service = createService();
    const module = new Module();
    repository.findModuleById.mockResolvedValue(module);

    await expect(service.getModuleById("module-1")).resolves.toBe(module);
    repository.findModuleById.mockResolvedValue(null);
    await expect(service.getModuleById("missing")).rejects.toMatchObject({ statusCode: 409 });
  });

  it("applies every provided module update, including empty and null values", async () => {
    const service = createService();
    const module = Object.assign(new Module(), {
      name: "Old",
      routeKey: "old",
      description: "Old description",
      icon: "old-icon",
      status: ModuleStatus.ACTIVE,
      sortOrder: 5,
      settings: { old: true },
    });
    repository.findModuleById.mockResolvedValue(module);

    await service.update({
      name: "Updated",
      code: "updated_billing",
      routeKey: "updated",
      description: null,
      icon: null,
      status: ModuleStatus.INACTIVE,
      sortOrder: 0,
      settings: {},
    }, "module-1");

    expect(module).toMatchObject({
      name: "Updated",
      code: "updated_billing",
      routeKey: "updated",
      description: null,
      icon: null,
      status: ModuleStatus.INACTIVE,
      sortOrder: 0,
      settings: {},
    });
    expect(repository.save).toHaveBeenCalledWith(module, manager);
    expect(repository.findModuleByCodeExcludeId).toHaveBeenCalledWith(
      "updated_billing",
      "module-1",
      manager,
    );
  });

  it("rejects updates with missing modules or invalid statuses", async () => {
    const service = createService();
    repository.findModuleById.mockResolvedValue(null);
    await expect(service.update({ name: "Updated" }, "missing"))
      .rejects.toMatchObject({ statusCode: 409 });

    repository.findModuleById.mockResolvedValue(new Module());
    await expect(service.update({ name: "Updated", status: "invalid" as ModuleStatus }, "module-1"))
      .rejects.toBeInstanceOf(AppError);

    await expect(service.update({ routeKey: "billing" }, "module-1"))
      .resolves.toBeDefined();
    expect(repository.findModuleByCodeExcludeId).not.toHaveBeenCalled();
    repository.findModuleByRouteKeyExcludeId.mockResolvedValue(new Module());
    await expect(service.update({ routeKey: "billing" }, "module-1"))
      .rejects.toMatchObject({ statusCode: 409, message: "Route key already exists." });
  });

  it("soft-deletes existing modules only", async () => {
    const service = createService();
    repository.findModuleById.mockResolvedValue(new Module());
    await expect(service.delete("module-1")).resolves.toEqual({ affected: 1 });
    expect(repository.delete).toHaveBeenCalledWith("module-1");

    repository.findModuleById.mockResolvedValue(null);
    await expect(service.delete("missing")).rejects.toMatchObject({ statusCode: 409 });
  });

  it("creates module-feature associations after validating all feature ids", async () => {
    const service = createService();
    repository.findModuleById.mockResolvedValue({ id: "module-1" });

    await service.createModuleFeature("module-1", ["feature-1", "feature-2"]);

    expect(repository.createModuleFeature).toHaveBeenCalledTimes(2);
    expect(repository.saveModuleFeatures).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ moduleId: "module-1", featureId: "feature-1" }),
      expect.objectContaining({ moduleId: "module-1", featureId: "feature-2" }),
    ]), manager);
  });

  it("rejects invalid module-feature associations without saving", async () => {
    const service = createService();
    repository.findModuleById.mockResolvedValue(null);
    await expect(service.createModuleFeature("missing", ["feature-1"]))
      .rejects.toMatchObject({ statusCode: 409 });

    repository.findModuleById.mockResolvedValue({ id: "module-1" });
    featureCatalogRepository.getFeatureCatalogByIds.mockResolvedValue([]);
    await expect(service.createModuleFeature("module-1", ["feature-1"]))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(repository.saveModuleFeatures).not.toHaveBeenCalled();
  });

  it("reads and replaces module-feature associations", async () => {
    const service = createService();
    const module = { id: "module-1" };
    const moduleFeatures = [{ id: "association-1" }];
    repository.findModuleById.mockResolvedValue(module);
    repository.getModuleFeaturesByModuleId.mockResolvedValue(moduleFeatures);

    await expect(service.getModuleFeaturesByModuleId("module-1")).resolves.toBe(moduleFeatures);
    await service.updateModuleFeature("module-1", ["feature-1", "feature-2"]);

    expect(repository.removeModuleFeaturesByModuleId).toHaveBeenCalledWith("module-1", manager);
    expect(repository.saveModuleFeatures).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ moduleId: "module-1", featureId: "feature-1" }),
      expect.objectContaining({ moduleId: "module-1", featureId: "feature-2" }),
    ]), manager);
  });

  it("rejects feature reads and updates for missing modules", async () => {
    const service = createService();
    repository.findModuleById.mockResolvedValue(null);

    await expect(service.getModuleFeaturesByModuleId("missing"))
      .rejects.toMatchObject({ statusCode: 409 });
    await expect(service.updateModuleFeature("missing", ["feature-1"]))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(repository.removeModuleFeaturesByModuleId).not.toHaveBeenCalled();
  });
});
