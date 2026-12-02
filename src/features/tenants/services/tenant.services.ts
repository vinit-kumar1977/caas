import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { Tenant } from "../entities/tenant.entities.js";
import { TenantStatus } from "../enums/tenant.enums.js";
import { tenantRepository, TenantRepository } from "../repositories/tenant.repositories.js";
import { ICreateTenant, IUpdateTenant } from "../validations/tenant.validations.js";

export class TenantService {
  constructor(private readonly repo: TenantRepository = tenantRepository) { }
  async create(tenantData: ICreateTenant): Promise<Tenant> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const existingTenant = await this.repo.findTenantByCode(tenantData.code, manager);
        if (existingTenant) throw new AppError("Tenant code already exists.", 409);
        const existingTenantSubDomain = await this.repo.findTenantBySubDomain(tenantData.subDomain, manager);
        if (existingTenantSubDomain) throw new AppError("Tenant sub domain already exists.", 409);
        if (tenantData.status) validateEnum(tenantData.status, TenantStatus, "status");

        const tenant = this.repo.create(
          {
            code: tenantData.code.trim(),
            name: tenantData.name,
            subDomain: tenantData.subDomain.trim(),
            status: tenantData.status,
            settings: tenantData.settings,
          },
          manager
        );
        return await this.repo.save(tenant, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllTenants(query: FullQueryInterface): Promise<Awaited<ReturnType<TenantRepository["findAllTenants"]>>> {
    try {
      return this.repo.findAllTenants(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllTenantsList(query: FullQueryInterface): Promise<Awaited<ReturnType<TenantRepository["findAllTenantsList"]>>> {
    try {
      return this.repo.findAllTenantsList(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getTenantDetail(id: string): Promise<Tenant> {
    try {
        const tenant = await this.repo.findTenantById(id);
        if (!tenant) throw new AppError("Tenant not found.", 409);
        return tenant
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async update(tenantData: IUpdateTenant, id: string): Promise<Tenant> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const tenant = await this.repo.findTenantById(id, manager);
        if (!tenant) throw new AppError("Tenant not found.", 409);
        if (tenantData.status) validateEnum(tenantData.status, TenantStatus, "status");

        if (tenantData.name !== undefined) tenant.name = tenantData.name;
        if (tenantData.status !== undefined) tenant.status = tenantData.status;
        if (tenantData.subDomain !== undefined) tenant.subDomain = tenantData.subDomain;
        if (tenantData.settings !== undefined) tenant.settings = tenantData.settings;

        return await this.repo.save(tenant, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async delete(id: string): Promise<Awaited<ReturnType<TenantRepository["delete"]>>> {
    try {
        const tenant = await this.repo.findTenantById(id);
        if (!tenant) throw new AppError("Tenant not found.", 409);
        return await this.repo.delete(id);
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const tenantService = new TenantService();