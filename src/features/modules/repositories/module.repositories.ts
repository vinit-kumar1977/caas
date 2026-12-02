import { DeepPartial, EntityManager, IsNull, Not, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { Module } from "../entities/module.entities.js";
import { MODULE_QUERY_POLICY } from "../configs/module.configs.js";
import { ModuleFeature } from "../entities/module-feature.entities.js";
import { FeatureCatalogStatus, ModuleStatus } from "../enums/module.enums.js";

export class ModuleRepository {

    private getRepo(manager?: EntityManager): Repository<Module> {
        return manager ? manager.getRepository(Module) : AppDataSource.getRepository(Module);
    }
    private getModuleFeatureRepo(manager?: EntityManager): Repository<ModuleFeature> {
        return manager ? manager.getRepository(ModuleFeature) : AppDataSource.getRepository(ModuleFeature);
    }

    async findModuleByRouteKey(routeKey: string, manager?: EntityManager) {
        return await this.getRepo(manager).findOneBy({ routeKey, deletedAt: IsNull() });
    }

    async findModuleByRouteKeyExcludeId(routeKey: string, id: string, manager?: EntityManager) {
        return await this.getRepo(manager).findOneBy({ routeKey, id: Not(id), deletedAt: IsNull() });
    }

    async findModuleByCode(code:string, manager?: EntityManager){
        return await this.getRepo(manager).findOneBy({code,deletedAt:IsNull(),status:ModuleStatus.ACTIVE});
    }

    async findModuleByCodeExcludeId(code:string,id:string, manager?: EntityManager){
        return await this.getRepo(manager).findOneBy({code,id:Not(id),deletedAt:IsNull(),status:ModuleStatus.ACTIVE});
    }

    async findModuleById(id: string, manager?: EntityManager) {
        return await this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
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

    async create(data: DeepPartial<Module>, manager?: EntityManager): Promise<Module> {
        return await this.getRepo(manager).create(data);
    }

    async save(module: Module, manager?: EntityManager): Promise<Module> {
        return await this.getRepo(manager).save(module);
    }

    async delete(id: string, manager?: EntityManager): Promise<any> {
        return await this.getRepo(manager).softDelete(id);
    }

    async createModuleFeature(data: Partial<ModuleFeature>, manager?: EntityManager): Promise<ModuleFeature> {
        return await this.getModuleFeatureRepo(manager).create(data);
    }

    async saveModuleFeatures(data: ModuleFeature[], manager?: EntityManager): Promise<ModuleFeature[]> {
        return await this.getModuleFeatureRepo(manager).save(data);
    }

    async getModuleFeaturesByModuleId(moduleId: string): Promise<ModuleFeature[]> {
        return await this.getModuleFeatureRepo().createQueryBuilder("mf")
            .leftJoinAndSelect("mf.feature", "feature", "feature.deletedAt IS NULL AND feature.status = :status", { status: FeatureCatalogStatus.ACTIVE })
            .leftJoinAndSelect("mf.module", "module", "module.deletedAt IS NULL AND module.status = :status", { status: ModuleStatus.ACTIVE })
            .select(["mf.id", "mf.status", "module.id", "module.name", "feature.id", "feature.name", "feature.featureType", "feature.features"])
            .where("mf.moduleId = :moduleId", { moduleId })
            .getMany();
    }

    async removeModuleFeaturesByModuleId(moduleId: string, manager?: EntityManager): Promise<void> {
        await this.getModuleFeatureRepo(manager).delete({ moduleId });
    }

}

export const moduleRepository = new ModuleRepository();