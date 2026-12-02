import { IsNull, Not } from "typeorm";
import type { DeepPartial, EntityManager, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { applySearchSortFilters, paginateQuery } from "../../../common/utils/query.utils.js";
import { User } from "../entities/user.entities.js";
import { USER_QUERY_POLICY } from "../configs/user.configs.js";
import { PasswordCredential } from "../entities/password-credential.entities.js";
import { ARGON2_OPTIONS } from "../../../common/utils/password.utils.js";

// function joinTenantProductsForFilter(
//   qb: SelectQueryBuilder<Tenant>,
//   query: FullQueryInterface,
// ): void {
//   if (query.filters?.some(({ field }) => field === "product_id")) {
//     qb.innerJoin(TenantProduct, "tp", "tp.tenant_id = t.id")
//       .distinct(true);
//   }
// }

export class UserRepository {

  private getRepo(manager?: EntityManager): Repository<User> {
    if (manager) {
      return manager.getRepository(User);
    }
    return AppDataSource.getRepository(User);
  }

  private getPasswordCredentialRepo(manager?: EntityManager): Repository<PasswordCredential> {
    if (manager) {
      return manager.getRepository(PasswordCredential);
    }
    return AppDataSource.getRepository(PasswordCredential);
  }

  findUserByEmail(email: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ email, deletedAt: IsNull() });
  }

  findUserByEmailExcludeId(email: string, id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ email, id: Not(id), deletedAt: IsNull() });
  }

  savePasswordCredential(user: User, passwordHash: string, manager?: EntityManager) {
    const passwordCredential = this.getPasswordCredentialRepo(manager).create({
      user,
      userId: user.id,
      passwordHash,
      hashParams:ARGON2_OPTIONS,
    });
    return this.getPasswordCredentialRepo(manager).save(passwordCredential);
  }

  findUserById(id: string, manager?: EntityManager) {
    return this.getRepo(manager).findOneBy({ id, deletedAt: IsNull() });
  }

  async findAllUsers(query: FullQueryInterface) {
    const repository = AppDataSource.getRepository(User);
    const qb = repository
      .createQueryBuilder("u")
      .where("u.deletedAt IS NULL");
    // joinTenantProductsForFilter(qb, query);
    // await applySearchSortFilters(
    //   qb,
    //   "u",
    //   query,
    //   USER_QUERY_POLICY,
    // );
    return paginateQuery(
      qb,
      query,
      USER_QUERY_POLICY,
    );
  }

  async findAllUsersList(query: FullQueryInterface) {
    const repository = AppDataSource.getRepository(User);
    const qb = repository
      .createQueryBuilder("u")
      .where("u.deletedAt IS NULL")
      .andWhere("u.status = :status", { status: "active" })
      .select(["u.id", "u.name", "u.email"])
    // joinTenantProductsForFilter(qb, query);
    await applySearchSortFilters(
      qb,
      "u",
      query,
      USER_QUERY_POLICY,
    );
    return paginateQuery(
      qb,
      query,
      USER_QUERY_POLICY,
    );
  }

  createQueryBuilder(alias = "t", manager?: EntityManager) {
    return this.getRepo(manager).createQueryBuilder(alias);
  }

  create(data: DeepPartial<User>, manager?: EntityManager): User {
    return this.getRepo(manager).create(data);
  }

  save(user: User, manager?: EntityManager) {
    return this.getRepo(manager).save(user);
  }

  delete(id: string, manager?: EntityManager) {
    return this.getRepo(manager).softDelete(id);
  }
}

export const userRepository = new UserRepository();