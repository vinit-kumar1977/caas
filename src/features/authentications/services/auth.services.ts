import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { EntityManager } from "typeorm";
import { authenticationRepository, AuthenticationRepository } from "../repositories/auth.repositories.js";
import { IAuthentication } from "../validations/auth.validations.js";
import { verifyPassword } from "../../../common/utils/password.utils.js";
import { productRepository, ProductRepository } from "../../products/repositories/product.repositories.js";
import { UserDevice } from "../../users/entities/user-device.entities.js";
import { User } from "../../users/entities/user.entities.js";
import { AuthMethod } from "../../users/enums/user.enums.js";
import { createHash } from "node:crypto";

const IDLE_SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
const ABSOLUTE_SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export interface LoginContext {
  ip?: string | null;
  userAgent?: string | null;
  location?: string | null;
  deviceFingerprint?: string | null;
}

export class AuthenticationService {
  constructor(
    private readonly repo: AuthenticationRepository = authenticationRepository,
    private readonly productRepo: ProductRepository = productRepository
  ) { }
  async login(loginData: IAuthentication, context: LoginContext = {}): Promise<User> {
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

        const loginAt = new Date();
        const ip = context.ip?.trim() || null;
        const userAgent = this.normalizeUserAgent(context.userAgent);
        const location = this.normalizeLocation(context.location);
        const fingerprintHash = this.createFingerprintHash(
          context.deviceFingerprint,
          userAgent,
          ip,
        );

        let device = await this.repo.findUserDeviceByFingerprintHash(
          existingModuleRouteKey.id,
          fingerprintHash,
          manager,
        );

        if (device) {
          device.userAgent = userAgent;
          device.ip = ip;
          device.lastGeo = location;
          device.lastSeenAt = loginAt;
        } else {
          device = new UserDevice();
          device.userId = existingModuleRouteKey.id;
          device.fingerprintHash = fingerprintHash;
          device.userAgent = userAgent;
          device.trustedUntil = null;
          device.firstSeenAt = loginAt;
          device.lastSeenAt = loginAt;
          device.ip = ip;
          device.lastGeo = location;
        }

        device = await this.repo.saveUserDevice(device, manager);

        await this.repo.createUserSession({
          userId: existingModuleRouteKey.id,
          deviceId: device.id,
          authMethods: [AuthMethod.PASSWORD],
          idleExpiresAt: new Date(loginAt.getTime() + IDLE_SESSION_DURATION_MS),
          absoluteExpiresAt: new Date(loginAt.getTime() + ABSOLUTE_SESSION_DURATION_MS),
        }, manager);

        await this.repo.updateLastLoginAt(existingModuleRouteKey.id, loginAt, manager);

        return existingModuleRouteKey;

      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  private normalizeUserAgent(userAgent?: string | null): string {
    const normalized = userAgent?.trim() || "unknown";
    if (normalized.length > 2048) {
      throw new AppError("User agent is too long.", 400);
    }
    return normalized;
  }

  private normalizeLocation(location?: string | null): string | null {
    const normalized = location?.trim();
    if (!normalized) return null;
    if (normalized.length > 100) {
      throw new AppError("Location is too long.", 400);
    }
    return normalized;
  }

  private createFingerprintHash(
    deviceFingerprint: string | null | undefined,
    userAgent: string,
    ip: string | null,
  ): string {
    const fingerprint = deviceFingerprint?.trim() || `${userAgent}|${ip ?? "unknown"}`;
    return createHash("sha256").update(fingerprint).digest("hex");
  }
}

export const authenticationService = new AuthenticationService();
