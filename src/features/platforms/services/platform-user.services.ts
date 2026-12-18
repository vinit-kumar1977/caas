import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { hashPassword } from "../../../common/utils/password.utils.js";
import { User } from "../../users/entities/user.entities.js";
import { UserStatus } from "../../users/enums/user.enums.js";
import {
  platformUserRepository,
  PlatformUserRepository,
} from "../repositories/platform-user.repositoris.js";
import {
  ICreatePlatformUser,
  IUpdatePlatformUser,
} from "../validations/platform-user.validations.js";

export class PlatformUserService {
  constructor(
    private readonly repo: PlatformUserRepository = platformUserRepository,
  ) {}

  async create(data: ICreatePlatformUser): Promise<User> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        if (await this.repo.findByEmail(data.email, manager)) {
          throw new AppError("Email already exists.", 409);
        }
        if (data.status) {
          validateEnum(data.status, UserStatus, "status");
        }

        const user = this.repo.create(
          {
            email: data.email,
            name: data.name,
            phoneNumber: data.phoneNumber ?? null,
            status: data.status,
            profile: data.profile ?? null,
            isPlatformUser: true,
            isSuperUser: data.isSuperUser ?? false,
          },
          manager,
        );
        const savedUser = await this.repo.save(user, manager);
        const passwordHash = await hashPassword(data.password);
        await this.repo.savePasswordCredential(
          savedUser,
          passwordHash,
          manager,
        );
        await this.repo.saveEmail(savedUser, data.email, manager);
        return savedUser;
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAll(query: FullQueryInterface) {
    try {
      return await this.repo.findAll(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getById(id: string): Promise<User> {
    try {
      const user = await this.repo.findById(id);
      if (!user) throw new AppError("Platform user not found.", 404);
      return user;
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async update(id: string, data: IUpdatePlatformUser): Promise<User> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const user = await this.repo.findById(id, manager);
        if (!user) throw new AppError("Platform user not found.", 404);
        if (data.status) {
          validateEnum(data.status, UserStatus, "status");
        }

        if (data.name !== undefined) user.name = data.name;
        if (data.status !== undefined) user.status = data.status;
        if (data.isSuperUser !== undefined) {
          user.isSuperUser = data.isSuperUser;
        }
        if (data.phoneNumber !== undefined) {
          user.phoneNumber = data.phoneNumber;
        }
        if (data.profile !== undefined) user.profile = data.profile;

        return await this.repo.save(user, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await AppDataSource.transaction(async (manager: EntityManager) => {
        const user = await this.repo.findById(id, manager);
        if (!user) throw new AppError("Platform user not found.", 404);
        await this.repo.delete(id, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const platformUserService = new PlatformUserService();
