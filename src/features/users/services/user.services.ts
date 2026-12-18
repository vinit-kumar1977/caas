import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { User } from "../entities/user.entities.js";
import { UserStatus } from "../enums/user.enums.js";
import { userRepository, UserRepository } from "../repositories/user.repositories.js";
import {
    ICreateUser,
    IUpdateUser,
} from "../validations/user.validations.js";
import { hashPassword } from "../../../common/utils/password.utils.js";

export class UserService {
    constructor(private readonly repo: UserRepository = userRepository) { }

    async create(userData: ICreateUser): Promise<User> {
        try {
            return await AppDataSource.transaction(async (manager: EntityManager) => {
                const existingUser = await this.repo.findUserByEmail(userData.email, manager);
                if (existingUser) throw new AppError("Email already exists.", 409);
                if (userData.status) validateEnum(userData.status, UserStatus, "status");
                const user = this.repo.create({
                    email: userData.email,
                    name: userData.name,
                    phoneNumber: userData.phoneNumber,
                    status: userData.status,
                    profile: userData.profile,
                }, manager);
                const savedUser = await this.repo.save(user, manager);
                const hashedPassword = await hashPassword(userData.password);
                await this.repo.savePasswordCredential(savedUser, hashedPassword, manager);
                await this.repo.saveUserEmail(savedUser,userData.email,manager);
                return savedUser;
            });

        } catch (error) {
            throw handleServiceError(error);
        }
    }

    async getAllUsers(query: FullQueryInterface): Promise<any> {
        try {
            return await this.repo.findAllUsers(query);
        } catch (error) {
            throw handleServiceError(error);
        }
    }

    async getAllUsersList(query: FullQueryInterface): Promise<any> {
        try {
            return await this.repo.findAllUsersList(query);
        } catch (error) {
            throw handleServiceError(error);
        }
    }

    async getUserDetail(id: string): Promise<User> {
        try {
            const user = await this.repo.findUserById(id);
            if (!user) throw new AppError("User not found.", 409);
            return user
        } catch (error) {
            throw handleServiceError(error);
        }
    }

    async update(userData: IUpdateUser, id: string): Promise<User> {
        try {
            return await AppDataSource.transaction(async (manager: EntityManager) => {
                const user = await this.repo.findUserById(id, manager);
                if (!user) throw new AppError("User not found.", 409);
                if (userData.status) validateEnum(userData.status, UserStatus, "status");

                if (userData.name !== undefined) user.name = userData.name;
                if (userData.status !== undefined) user.status = userData.status;
                if (userData.phoneNumber !== undefined) user.phoneNumber = userData.phoneNumber;
                if (userData.profile !== undefined) user.profile = userData.profile;

                return await this.repo.save(user, manager);
            });
        } catch (error) {
            throw handleServiceError(error);
        }
    }

    async delete(id: string): Promise<Awaited<ReturnType<UserRepository["delete"]>>> {
        try {
            const user = await this.repo.findUserById(id);
            if (!user) throw new AppError("User not found.", 409);
            return await this.repo.delete(id);
        } catch (error) {
            throw handleServiceError(error);
        }
    }
}

export const userService = new UserService();