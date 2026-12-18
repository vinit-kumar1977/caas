import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { EntityManager } from "typeorm";
import { authenticationRepository, AuthenticationRepository } from "../repositories/auth.repositories.js";
import { IAuthentication } from "../validations/auth.validations.js";
import { verifyPassword } from "../../../common/utils/password.utils.js";
import { productRepository, ProductRepository } from "../../products/repositories/product.repositories.js";

export class AuthenticationService {
  constructor(
    private readonly repo: AuthenticationRepository = authenticationRepository,
    private readonly productRepo: ProductRepository = productRepository
  ) { }
  async login(loginData: IAuthentication): Promise<any> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        /* validate product code */
        const product = await this.productRepo.findProductByCode(loginData.productCode, manager);
        if (!product) throw new AppError("Product not found.", 409);
        /* find user by email */
        const existingModuleRouteKey = await this.repo.findUserByEmail(loginData.email, manager);
        if (!existingModuleRouteKey) throw new AppError("User not found.", 409);
        /* validate password */
        const userPasswordCredential = await this.repo.findUserPasswordCredentialByUserId(existingModuleRouteKey.id, manager);
        if (!userPasswordCredential) throw new AppError("Invalid email or password.", 409);
        if(!(await verifyPassword(loginData.password, userPasswordCredential.passwordHash))) throw new AppError("Invalid email or password.", 409);
        
        return existingModuleRouteKey;

      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

  export const authenticationService = new AuthenticationService();
