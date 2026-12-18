import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthenticationRepository } from "../../src/features/authentications/repositories/auth.repositories.js";
import { AuthenticationService } from "../../src/features/authentications/services/auth.services.js";
import type { IAuthentication } from "../../src/features/authentications/validations/auth.validations.js";
import type { ProductRepository } from "../../src/features/products/repositories/product.repositories.js";
import { AuthMethod } from "../../src/features/users/enums/user.enums.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  verifyPassword: vi.fn(),
}));

vi.mock("../../src/infrastructures/database/data-source.database.js", () => ({
  AppDataSource: {
    transaction: mocks.transaction,
  },
}));

vi.mock("../../src/common/utils/password.utils.js", () => ({
  verifyPassword: mocks.verifyPassword,
}));

describe("AuthenticationService login metadata", () => {
  let repository: {
    findUserByEmail: ReturnType<typeof vi.fn>;
    findUserPasswordCredentialByUserId: ReturnType<typeof vi.fn>;
    findUserDeviceByFingerprintHash: ReturnType<typeof vi.fn>;
    saveUserDevice: ReturnType<typeof vi.fn>;
    createUserSession: ReturnType<typeof vi.fn>;
    updateLastLoginAt: ReturnType<typeof vi.fn>;
  };
  let productRepository: {
    findProductByCode: ReturnType<typeof vi.fn>;
  };
  let manager: object;

  beforeEach(() => {
    manager = {};
    mocks.transaction.mockImplementation(
      async (callback: (transactionManager: never) => Promise<unknown>) =>
        callback(manager as never),
    );
    mocks.verifyPassword.mockResolvedValue(true);
    repository = {
      findUserByEmail: vi.fn().mockResolvedValue({ id: "user-1" }),
      findUserPasswordCredentialByUserId: vi.fn().mockResolvedValue({
        passwordHash: "hash",
      }),
      findUserDeviceByFingerprintHash: vi.fn().mockResolvedValue(null),
      saveUserDevice: vi.fn().mockImplementation(async (device) => ({
        ...device,
        id: "device-1",
      })),
      createUserSession: vi.fn().mockResolvedValue({ id: "session-1" }),
      updateLastLoginAt: vi.fn().mockResolvedValue(undefined),
    };
    productRepository = {
      findProductByCode: vi.fn().mockResolvedValue({ id: "product-1" }),
    };
  });

  it("stores device, session, IP, location, and last-login metadata", async () => {
    const service = new AuthenticationService(
      repository as unknown as AuthenticationRepository,
      productRepository as unknown as ProductRepository,
    );
    const loginData: IAuthentication = {
      email: "user@example.com",
      productCode: "core_platform",
      password: "password123",
    };

    await service.login(loginData, {
      ip: "203.0.113.10",
      userAgent: "Test Browser",
      location: "India / Maharashtra",
      deviceFingerprint: "raw-device-fingerprint",
    });

    const fingerprintHash = createHash("sha256")
      .update("raw-device-fingerprint")
      .digest("hex");
    expect(repository.findUserDeviceByFingerprintHash).toHaveBeenCalledWith(
      "user-1",
      fingerprintHash,
      manager,
    );
    expect(repository.saveUserDevice).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        fingerprintHash,
        userAgent: "Test Browser",
        ip: "203.0.113.10",
        lastGeo: "India / Maharashtra",
      }),
      manager,
    );
    expect(repository.createUserSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        deviceId: "device-1",
        authMethods: [AuthMethod.PASSWORD],
        idleExpiresAt: expect.any(Date),
        absoluteExpiresAt: expect.any(Date),
      }),
      manager,
    );
    expect(repository.updateLastLoginAt).toHaveBeenCalledWith(
      "user-1",
      expect.any(Date),
      manager,
    );
  });
});
