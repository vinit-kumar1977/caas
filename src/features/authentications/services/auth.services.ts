import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { userRepository, UserRepository } from "../../users/repositories/user.repositories.js";
import { ILogin } from "../validations/auth.validations.js";
import { verifyPassword } from "../../../common/utils/password.utils.js";

export class AuthService {
    constructor(private readonly repo: UserRepository = userRepository) { }
    async login(loginData: ILogin): Promise<any> {
        try {
            return await AppDataSource.transaction(async (manager: EntityManager) => {
                /* find user by email */
                const user = await this.repo.findUserByEmail(loginData.email, manager);
                if (!user) throw new AppError("Invalid email or password", 401);
                /* validate password */
                const userPassword = await this.repo.getUserPasswordByUserId(user.id, manager);
                if (userPassword) throw new AppError("Invalid email or password", 401);
                /* match password */
                if (!verifyPassword(loginData.password, userPassword?.passwordHash)) {
                    throw new AppError("Invalid email or password", 401);
                }
            });
        } catch (error) {
            throw handleServiceError(error);
        }
    }

}

export const authService = new AuthService();