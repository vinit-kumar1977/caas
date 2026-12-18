import {
  DeepPartial,
  EntityManager,
  IsNull,
  Repository,
} from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import {
  applySearchSortFilters,
  paginateQuery,
} from "../../../common/utils/query.utils.js";
import { USER_QUERY_POLICY } from "../../users/configs/user.configs.js";
import { PasswordCredential } from "../../users/entities/password-credential.entities.js";
import { UserEmail } from "../../users/entities/user-email.entities.js";
import { User } from "../../users/entities/user.entities.js";
import { ARGON2_OPTIONS } from "../../../common/utils/password.utils.js";

export class PlatformUserRepository {
  private getUserRepo(manager?: EntityManager): Repository<User> {
    return manager
      ? manager.getRepository(User)
      : AppDataSource.getRepository(User);
  }

  private getPasswordRepo(
    manager?: EntityManager,
  ): Repository<PasswordCredential> {
    return manager
      ? manager.getRepository(PasswordCredential)
      : AppDataSource.getRepository(PasswordCredential);
  }

  private getEmailRepo(manager?: EntityManager): Repository<UserEmail> {
    return manager
      ? manager.getRepository(UserEmail)
      : AppDataSource.getRepository(UserEmail);
  }

  findByEmail(email: string, manager?: EntityManager) {
    return this.getUserRepo(manager).findOneBy({
      email,
      deletedAt: IsNull(),
    });
  }

  findById(id: string, manager?: EntityManager) {
    return this.getUserRepo(manager).findOneBy({
      id,
      isPlatformUser: true,
      deletedAt: IsNull(),
    });
  }

  async findAll(query: FullQueryInterface) {
    const qb = this.getUserRepo()
      .createQueryBuilder("u")
      .where("u.deletedAt IS NULL")
      .andWhere("u.isPlatformUser = :isPlatformUser", {
        isPlatformUser: true,
      });
    await applySearchSortFilters(qb, "u", query, USER_QUERY_POLICY);
    return paginateQuery(qb, query, USER_QUERY_POLICY);
  }

  create(data: DeepPartial<User>, manager?: EntityManager) {
    return this.getUserRepo(manager).create(data);
  }

  save(user: User, manager?: EntityManager) {
    return this.getUserRepo(manager).save(user);
  }

  delete(id: string, manager?: EntityManager) {
    return this.getUserRepo(manager).softDelete(id);
  }

  savePasswordCredential(
    user: User,
    passwordHash: string,
    manager?: EntityManager,
  ) {
    const repo = this.getPasswordRepo(manager);
    return repo.save(
      repo.create({
        user,
        userId: user.id,
        passwordHash,
        hashParams: ARGON2_OPTIONS,
      }),
    );
  }

  saveEmail(user: User, email: string, manager?: EntityManager) {
    const repo = this.getEmailRepo(manager);
    return repo.save(
      repo.create({
        user,
        userId: user.id,
        email,
      }),
    );
  }
}

export const platformUserRepository = new PlatformUserRepository();
