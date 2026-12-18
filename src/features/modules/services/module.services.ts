import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { Module } from "../entities/module.entities.js";
import { ModuleFeature } from "../entities/module-feature.entities.js";
import { ModuleStatus } from "../enums/module.enums.js";
import { FeatureCatalogRepository, featureCatalogRepository } from "../repositories/feature-catalog.repositories.js";
import { moduleRepository, ModuleRepository } from "../repositories/module.repositories.js";
import { ICreateModule, IUpdateModule } from "../validations/module.validations.js";
import { EntityManager } from "typeorm";

export class ModuleService {
  constructor(
    private readonly repo: ModuleRepository = moduleRepository,
    private readonly featureCatalogRepo: FeatureCatalogRepository = featureCatalogRepository
  ) { }
  async createModule(moduleData: ICreateModule): Promise<Module> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const existingModuleRouteKey = await this.repo.findModuleByRouteKey(moduleData.routeKey, manager);
        if (existingModuleRouteKey) throw new AppError("Route key already exists.", 409);
        const existingModuleCode = await this.repo.findModuleByCode(moduleData.code, manager);
        if(existingModuleCode) throw new AppError("Code already Exist.",409)
        if (moduleData.status) validateEnum(moduleData.status, ModuleStatus, "status");

        const module = await this.repo.create(
          {
            name: moduleData.name,
            code:moduleData.code,
            description: moduleData.description ?? null,
            icon: moduleData.icon,
            status: moduleData.status,
            routeKey: moduleData.routeKey,
            settings: moduleData.settings,
          },
        );
        return await this.repo.save(module);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllModules(query: FullQueryInterface): Promise<Awaited<ReturnType<ModuleRepository["findAllModules"]>>> {
    try {
      return this.repo.findAllModules(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllProductsList(query: FullQueryInterface): Promise<Awaited<ReturnType<ModuleRepository["findAllModulesList"]>>> {
    try {
      return await this.repo.findAllModulesList(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getModuleById(id: string): Promise<Module> {
    try {
      const module = await this.repo.findModuleById(id);
      if (!module) throw new AppError("Module not found.", 409);
      return module;
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async update(moduleData: IUpdateModule, id: string): Promise<Module> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const module = await this.repo.findModuleById(id, manager);
        if (!module) throw new AppError("Module not found.", 409);
        if (moduleData.code !== undefined) {
          const moduleCode = await this.repo.findModuleByCodeExcludeId(moduleData.code, id, manager);
          if (moduleCode) throw new AppError("Module Code already exist", 409);
          module.code = moduleData.code;
        }
        if (moduleData.status) validateEnum(moduleData.status, ModuleStatus, "status");
        if (moduleData.routeKey !== undefined) {
          const existingModule = await this.repo.findModuleByRouteKeyExcludeId(moduleData.routeKey, id, manager);
          if (existingModule) throw new AppError("Route key already exists.", 409);
          module.routeKey = moduleData.routeKey;
        }
        if (moduleData.name !== undefined) module.name = moduleData.name;
        if (moduleData.status !== undefined) module.status = moduleData.status;
        if (moduleData.icon !== undefined) module.icon = moduleData.icon;
        if (moduleData.settings !== undefined) module.settings = moduleData.settings;
        if (moduleData.description !== undefined) module.description = moduleData.description;
        if (moduleData.sortOrder !== undefined) module.sortOrder = moduleData.sortOrder;

        return await this.repo.save(module, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async delete(id: string): Promise<Awaited<ReturnType<ModuleRepository["delete"]>>> {
    try {
      const module = await this.repo.findModuleById(id);
      if (!module) throw new AppError("Module not found.", 409);
      return await this.repo.delete(id);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async createModuleFeature(moduleId: string, featureIds: string[]): Promise<ModuleFeature[]> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const module = await this.repo.findModuleById(moduleId, manager);
        if (!module) throw new AppError("Module not found.", 409);
        const features = await this.featureCatalogRepo.getFeatureCatalogByIds(featureIds, manager);
        if (features.length !== featureIds.length) throw new AppError("One or more features not found.", 409);
        const moduleFeatures = await Promise.all(
          features.map(feature =>
            this.repo.createModuleFeature({
              moduleId: module.id,
              module,
              feature,
              featureId: feature.id,
            }, manager)
          )
        );

        return await this.repo.saveModuleFeatures(moduleFeatures, manager);

      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getModuleFeaturesByModuleId(moduleId: string): Promise<ModuleFeature[]> {
    try {
      const module = await this.repo.findModuleById(moduleId);
      if (!module) throw new AppError("Module not found.", 409);
      return await this.repo.getModuleFeaturesByModuleId(moduleId);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async updateModuleFeature(moduleId: string, featureIds: string[]): Promise<ModuleFeature[]> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const module = await this.repo.findModuleById(moduleId, manager);
        if (!module) throw new AppError("Module not found.", 409);
        const features = await this.featureCatalogRepo.getFeatureCatalogByIds(featureIds, manager);
        if (features.length !== featureIds.length) throw new AppError("One or more features not found.", 409);
        await this.repo.removeModuleFeaturesByModuleId(moduleId, manager);
        const moduleFeatures = await Promise.all(
          features.map(feature =>
            this.repo.createModuleFeature({
              moduleId: module.id,
              module,
              feature,
              featureId: feature.id,
            }, manager)
          )
        );
        return await this.repo.saveModuleFeatures(moduleFeatures, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
        
}

  export const moduleService = new ModuleService();