import {EntityManager, IsNull, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { User } from "../../users/entities/user.entities.js";
import { PasswordCredential } from "../../users/entities/password-credential.entities.js";
import { UserStatus } from "../../users/enums/user.enums.js";
import { UserDevice } from "../../users/entities/user-device.entities.js";
import { UserSession } from "../../users/entities/session.entities.js";
import { DeepPartial } from "typeorm";

export class AuthenticationRepository {

    private getUserRepo(manager?: EntityManager): Repository<User> {
        return manager ? manager.getRepository(User) : AppDataSource.getRepository(User);
    }
    private getPasswordRepo(manager?: EntityManager): Repository<PasswordCredential> {
        return manager ? manager.getRepository(PasswordCredential) : AppDataSource.getRepository(PasswordCredential);
    }
    private getDeviceRepo(manager?: EntityManager): Repository<UserDevice> {
        return manager ? manager.getRepository(UserDevice) : AppDataSource.getRepository(UserDevice);
    }
    private getSessionRepo(manager?: EntityManager): Repository<UserSession> {
        return manager ? manager.getRepository(UserSession) : AppDataSource.getRepository(UserSession);
    }

    async findUserByEmail(email: string, manager?: EntityManager) {
        return await this.getUserRepo(manager).findOneBy({ email, deletedAt: IsNull(),status: UserStatus.ACTIVE });
    }

    async findUserPasswordCredentialByUserId(userId: string, manager?: EntityManager) {
        return await this.getPasswordRepo(manager).findOne({ where: { userId },select: {passwordHash: true} });
    }

    async findUserDeviceByFingerprintHash(userId: string, fingerprintHash: string, manager?: EntityManager) {
        return await this.getDeviceRepo(manager).findOneBy({ userId, fingerprintHash });
    }

    async saveUserDevice(device: UserDevice, manager?: EntityManager) {
        return await this.getDeviceRepo(manager).save(device);
    }

    async createUserSession(sessionData: DeepPartial<UserSession>, manager?: EntityManager) {
        const repo = this.getSessionRepo(manager);
        return await repo.save(repo.create(sessionData));
    }

    async updateLastLoginAt(userId: string, loginAt: Date, manager?: EntityManager) {
        await this.getUserRepo(manager).update({ id: userId }, { lastLoginAt: loginAt });
    }

}

export const authenticationRepository = new AuthenticationRepository();