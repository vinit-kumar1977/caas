import {EntityManager, IsNull, MoreThan, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { User } from "../../users/entities/user.entities.js";
import { PasswordCredential } from "../../users/entities/password-credential.entities.js";
import { UserStatus } from "../../users/enums/user.enums.js";
import { UserDevice } from "../../users/entities/user-device.entities.js";
import { UserSession } from "../../users/entities/session.entities.js";
import { DeepPartial } from "typeorm";
import { RefreshToken } from "../../users/entities/refresh-token.entities.js";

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
    private getRefreshTokenRepo(manager?: EntityManager): Repository<RefreshToken> {
        return manager ? manager.getRepository(RefreshToken) : AppDataSource.getRepository(RefreshToken);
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

    async createRefreshToken(tokenData: DeepPartial<RefreshToken>, manager?: EntityManager) {
        const repo = this.getRefreshTokenRepo(manager);
        return await repo.save(repo.create(tokenData));
    }

    async updateLastLoginAt(userId: string, loginAt: Date, manager?: EntityManager) {
        await this.getUserRepo(manager).update({ id: userId }, { lastLoginAt: loginAt });
    }

    async findUserById(userId: string, manager?: EntityManager) {
        return await this.getUserRepo(manager).findOneBy({
            id: userId,
            deletedAt: IsNull(),
        });
    }

    async findActiveSessionById(sessionId: string, userId: string) {
        const now = new Date();
        return await this.getSessionRepo().findOne({
            where: {
                id: sessionId,
                userId,
                revokedAt: IsNull(),
                idleExpiresAt: MoreThan(now),
                absoluteExpiresAt: MoreThan(now),
            },
            select: {
                id: true,
                userId: true,
            },
        });
    }

}

export const authenticationRepository = new AuthenticationRepository();