import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FeatureCatalog } from "../entities/feature-catalog.entities.js";
import { FeatureCatalogStatus } from "../enums/module.enums.js";
import { featureCatalogRepository, FeatureCatalogRepository } from "../repositories/feature-catalog.repositories.js";
import { ICreateFeatureCatalog, IUpdateFeatureCatalog } from "../validations/feature-catalog.validations.js";

export class FeatureCatalogService {
  constructor(private readonly repo: FeatureCatalogRepository = featureCatalogRepository) { }
  async createFeatureCatalog(featureCatalogData: ICreateFeatureCatalog): Promise<FeatureCatalog> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const existingFeatureCatalogName = await this.repo.findFeatureCatalogByName(featureCatalogData.name, manager);
        if(existingFeatureCatalogName) throw new AppError("Feature name already exists.", 409);
        if (featureCatalogData.status) validateEnum(featureCatalogData.status, FeatureCatalogStatus, "status");

        const featureCatalog = await this.repo.create(
          {
            name: featureCatalogData.name,
            featureType: featureCatalogData.featureType,
            isSystem: featureCatalogData.isSystem || false,
            description: featureCatalogData.description ?? null,
            status: featureCatalogData.status,
            features: featureCatalogData.features,
          },
        );
        return await this.repo.save(featureCatalog);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllFeatureCatalogs(query: FullQueryInterface): Promise<Awaited<ReturnType<FeatureCatalogRepository["findAllFeatureCatalogs"]>>> {
    try {
      return this.repo.findAllFeatureCatalogs(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllFeatureCatalogsList(query: FullQueryInterface): Promise<Awaited<ReturnType<FeatureCatalogRepository["findAllFeatureCatalogsList"]>>> {
    try {
      return this.repo.findAllFeatureCatalogsList(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getFeatureCatalogById(id: string): Promise<FeatureCatalog> {
    try {
        const featureCatalog = await this.repo.findFeatureCatalogById(id);
        if (!featureCatalog) throw new AppError("Feature catalog not found.", 409);
        return featureCatalog;
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async update(featureCatalogData: IUpdateFeatureCatalog, id: string): Promise<FeatureCatalog> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const featureCatalog = await this.repo.findFeatureCatalogById(id, manager);
        if (!featureCatalog) throw new AppError("Feature catalog not found.", 409);
        const existingFeatureCatalogName = await this.repo.findFeatureCatalogByNameExcludeId(featureCatalogData.name, id, manager);
        if(existingFeatureCatalogName) throw new AppError("Feature name already exists.", 409);
        if (featureCatalogData.status) validateEnum(featureCatalogData.status, FeatureCatalogStatus, "status");
        if (featureCatalogData.features !== undefined) featureCatalog.features = featureCatalogData.features;
        if (featureCatalogData.featureType !== undefined) featureCatalog.featureType = featureCatalogData.featureType;
        if (featureCatalogData.isSystem !== undefined) featureCatalog.isSystem = featureCatalogData.isSystem;
        if (featureCatalogData.name !== undefined) featureCatalog.name = featureCatalogData.name;
        if (featureCatalogData.status !== undefined) featureCatalog.status = featureCatalogData.status;
        if (featureCatalogData.description !== undefined) featureCatalog.description = featureCatalogData.description;

        return await this.repo.save(featureCatalog, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async delete(id: string): Promise<Awaited<ReturnType<FeatureCatalogRepository["delete"]>>> {
    try {
        const featureCatalog = await this.repo.findFeatureCatalogById(id);
        if (!featureCatalog) throw new AppError("Feature catalog not found.", 409);
        return await this.repo.delete(id);
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const featureCatalogService = new FeatureCatalogService();