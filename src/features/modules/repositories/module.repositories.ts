import { DeepPartial, IsNull, Not, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { Module } from "../entities/module.entities.js";
import { MODULE_QUERY_POLICY } from "../configs/module.configs.js";
import { ModuleFeature } from "../entities/module-feature.entities.js";
import { FeatureCatalogStatus, ModuleStatus } from "../enums/module.enums.js";

export class ModuleRepository {

    private getRepo(): Repository<Module> {
        return AppDataSource.getRepository(Module);
    }
    private getModuleFeatureRepo(): Repository<ModuleFeature> {
        return AppDataSource.getRepository(ModuleFeature);
    }

    async findModuleByRouteKey(routeKey: string) {
        return await this.getRepo().findOneBy({ routeKey, deletedAt: IsNull() });
    }

    async findModuleByRouteKeyExcludeId(routeKey: string, id: string) {
        return await this.getRepo().findOneBy({ routeKey, id: Not(id), deletedAt: IsNull() });
    }

    async findModuleByCode(code:string){
        return await this.getRepo().findOneBy({code,deletedAt:IsNull(),status:ModuleStatus.ACTIVE});
    }

    async findModuleByCodeExcludeId(code:string,id:string){
        return await this.getRepo().findOneBy({code,id:Not(id),deletedAt:IsNull(),status:ModuleStatus.ACTIVE});
    }

    async findModuleById(id: string) {
        return await this.getRepo().findOneBy({ id, deletedAt: IsNull() });
    }

    async findAllModules(query: FullQueryInterface) {
        const repository = AppDataSource.getRepository(Module);
        const qb = repository
            .createQueryBuilder("m")
            .where("m.deletedAt IS NULL")
        await applySearchSortFilters(
            qb,
            "m",
            query,
            MODULE_QUERY_POLICY,
        );
        return paginateQuery(
            qb,
            query,
            MODULE_QUERY_POLICY,
        );
    }

    async findAllModulesList(query: FullQueryInterface) {
        const repository = AppDataSource.getRepository(Module);
        const qb = repository
            .createQueryBuilder("m")
            .where("m.deletedAt IS NULL")
            .andWhere("m.status = :status", { status: ModuleStatus.ACTIVE })
            .select(["m.id", "m.name", "m.icon", "m.route_key"])
        await applySearchSortFilters(
            qb,
            "m",
            query,
            MODULE_QUERY_POLICY,
        );
        return paginateQuery(
            qb,
            query,
            MODULE_QUERY_POLICY,
        );
    }

    async create(data: DeepPartial<Module>): Promise<Module> {
        return await this.getRepo().create(data);
    }

    async save(module: Module): Promise<Module> {
        return await this.getRepo().save(module);
    }

    async delete(id: string) {
        return await this.getRepo().softDelete(id);
    }

    async createModuleFeature(data: Partial<ModuleFeature>): Promise<ModuleFeature> {
        return await this.getModuleFeatureRepo().create(data);
    }

    async saveModuleFeatures(data: ModuleFeature[]): Promise<ModuleFeature[]> {
        return await this.getModuleFeatureRepo().save(data);
    }

    async getModuleFeaturesByModuleId(moduleId: string): Promise<ModuleFeature[]> {
        return await this.getModuleFeatureRepo().createQueryBuilder("mf")
            .leftJoinAndSelect("mf.feature", "feature", "feature.deletedAt IS NULL AND feature.status = :status", { status: FeatureCatalogStatus.ACTIVE })
            .leftJoinAndSelect("mf.module", "module", "module.deletedAt IS NULL AND module.status = :status", { status: ModuleStatus.ACTIVE })
            .select(["mf.id", "mf.status", "module.id", "module.name", "feature.id", "feature.name", "feature.featureType", "feature.features"])
            .where("mf.moduleId = :moduleId", { moduleId })
            .getMany();
    }

    async removeModuleFeaturesByModuleId(moduleId: string): Promise<void> {
        await this.getModuleFeatureRepo().delete({ moduleId });
    }

}

export const moduleRepository = new ModuleRepository();