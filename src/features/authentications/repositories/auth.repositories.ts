import {EntityManager, IsNull, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { User } from "../../users/entities/user.entities.js";
import { PasswordCredential } from "../../users/entities/password-credential.entities.js";
import { UserStatus } from "../../users/enums/user.enums.js";

export class AuthenticationRepository {

    private getUserRepo(manager?: EntityManager): Repository<User> {
        return manager ? manager.getRepository(User) : AppDataSource.getRepository(User);
    }
    private getPasswordRepo(manager?: EntityManager): Repository<PasswordCredential> {
        return manager ? manager.getRepository(PasswordCredential) : AppDataSource.getRepository(PasswordCredential);
    }

    async findUserByEmail(email: string, manager?: EntityManager) {
        return await this.getUserRepo(manager).findOneBy({ email, deletedAt: IsNull(),status: UserStatus.ACTIVE });
    }

    async findUserPasswordCredentialByUserId(userId: string, manager?: EntityManager) {
        return await this.getPasswordRepo(manager).findOne({ where: { userId },select: {passwordHash: true} });
    }

}

export const authenticationRepository = new AuthenticationRepository();