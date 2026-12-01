import { DeepPartial, IsNull, Not, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { FeatureCatalog } from "../entities/feature-catalog.entities.js";
import { FEATURE_CATALOG_QUERY_POLICY } from "../configs/feature-catalog.configs.js";
import { FeatureCatalogStatus } from "../enums/module.enums.js";

export class FeatureCatalogRepository {

    private getRepo(): Repository<FeatureCatalog> {
        return AppDataSource.getRepository(FeatureCatalog);
    }
    
    async findFeatureCatalogByName(name:string){
        return await this.getRepo().findOneBy({name,deletedAt:IsNull()});
    }

    async findFeatureCatalogByNameExcludeId(name:string,id:string){
        return await this.getRepo().findOneBy({name,id:Not(id),deletedAt:IsNull()});
    }

    async findFeatureCatalogById(id: string) {
        return await this.getRepo().findOneBy({ id, deletedAt: IsNull() });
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

    async create(data: DeepPartial<FeatureCatalog>): Promise<FeatureCatalog> {
        return await this.getRepo().create(data);
    }

    async save(featureCatalog: FeatureCatalog): Promise<FeatureCatalog> {
        return await this.getRepo().save(featureCatalog);
    }

    async delete(id: string) {
        return await this.getRepo().softDelete(id);
    }

    async getFeatureCatalogByIds(featureIds: string[]): Promise<FeatureCatalog[]> {
        return await this.getRepo().createQueryBuilder("fc")
            .where("fc.id IN (:...featureIds)", { featureIds })
            .andWhere("fc.deletedAt IS NULL")
            .andWhere("fc.status = :status", { status: FeatureCatalogStatus.ACTIVE })
            .getMany();
    }
}

export const featureCatalogRepository = new FeatureCatalogRepository();