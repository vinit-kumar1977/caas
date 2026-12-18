import { DeepPartial, EntityManager, IsNull, Not, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { FeatureCatalog } from "../entities/feature-catalog.entities.js";
import { FEATURE_CATALOG_QUERY_POLICY } from "../configs/feature-catalog.configs.js";
import { FeatureCatalogStatus } from "../enums/module.enums.js";

export class FeatureCatalogRepository {

    private getRepo(manager?: EntityManager): Repository<FeatureCatalog> {
        return manager ? manager.getRepository(FeatureCatalog) : AppDataSource.getRepository(FeatureCatalog);
    }
    
    async findFeatureCatalogByName(name:string, manager?: EntityManager){
        return await this.getRepo(manager).findOneBy({name,deletedAt:IsNull()});
    }

    async findFeatureCatalogByNameExcludeId(name:string,id:string, manager?: EntityManager){
        return await this.getRepo(manager).findOneBy({name,id:Not(id),deletedAt:IsNull()});
    }

    async findFeatureCatalogById(id: string, manager?: EntityManager) {
        return await this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
    }

    async findAllFeatureCatalogs(query: FullQueryInterface) {
        const repository = AppDataSource.getRepository(FeatureCatalog);
        const qb = repository
            .createQueryBuilder("fc")
            .where("fc.deletedAt IS NULL")
        await applySearchSortFilters(
            qb,
            "fc",
            query,
            FEATURE_CATALOG_QUERY_POLICY,
        );
        return await paginateQuery(
            qb,
            query,
            FEATURE_CATALOG_QUERY_POLICY,
        );
    }

    async findAllFeatureCatalogsList(query: FullQueryInterface) {
        const repository = AppDataSource.getRepository(FeatureCatalog);
        const qb = repository
            .createQueryBuilder("fc")
            .where("fc.deletedAt IS NULL")
            .andWhere("fc.status = :status", { status: FeatureCatalogStatus.ACTIVE })
            .select(["fc.id", "fc.name", "fc.featureType", "fc.features"]);
        await applySearchSortFilters(
            qb,
            "fc",
            query,
            FEATURE_CATALOG_QUERY_POLICY,
        );
        return await paginateQuery(
            qb,
            query,
            FEATURE_CATALOG_QUERY_POLICY,
        );
    }

    async create(data: DeepPartial<FeatureCatalog>, manager?: EntityManager): Promise<FeatureCatalog> {
        return await this.getRepo(manager).create(data);
    }

    async save(featureCatalog: FeatureCatalog, manager?: EntityManager): Promise<FeatureCatalog> {
        return await this.getRepo(manager).save(featureCatalog);
    }

    async delete(id: string, manager?: EntityManager) {
        return await this.getRepo(manager).softDelete(id);
    }

    async getFeatureCatalogByIds(featureIds: string[], manager?: EntityManager): Promise<FeatureCatalog[]> {
        return await this.getRepo(manager).createQueryBuilder("fc")
            .where("fc.id IN (:...featureIds)", { featureIds })
            .andWhere("fc.deletedAt IS NULL")
            .andWhere("fc.status = :status", { status: FeatureCatalogStatus.ACTIVE })
            .getMany();
    }
}

export const featureCatalogRepository = new FeatureCatalogRepository();