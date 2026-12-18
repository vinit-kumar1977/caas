import {
  EntityManager,
  IsNull,
  Repository,
} from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { PasswordCredential } from "../../users/entities/password-credential.entities.js";
import { UserEmail } from "../../users/entities/user-email.entities.js";
import { VerificationToken } from "../../users/entities/verification-token.entities.js";
import { VerificationTokenPurpose } from "../../users/enums/user.enums.js";
import { ARGON2_OPTIONS } from "../../../common/utils/password.utils.js";
import { User } from "../../users/entities/user.entities.js";
import { PlatformRole } from "../entities/platform-role.entities.js";
import { PlatformPermission } from "../entities/platform-permission.entities.js";
import { PlatformRolePermission } from "../entities/platform-role-permission.entities.js";
import {
  PlatformPermissionStatus,
} from "../enums/platform.enums.js";

export class SuperUserBootstrapRepository {
  private getUserRepo(manager?: EntityManager): Repository<User> {
    return manager
      ? manager.getRepository(User)
      : AppDataSource.getRepository(User);
  }

  findByEmail(email: string, manager?: EntityManager) {
    return this.getUserRepo(manager).findOneBy({
      email,
      deletedAt: IsNull(),
    });
  }

  createUser(data: Partial<User>, manager?: EntityManager) {
    return this.getUserRepo(manager).create(data);
  }

  saveUser(user: User, manager?: EntityManager) {
    return this.getUserRepo(manager).save(user);
  }

  findRoleByCode(code: string, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(PlatformRole)
      : AppDataSource.getRepository(PlatformRole);
    return repo.findOneBy({
      code,
      deletedAt: IsNull(),
    });
  }

  createRole(data: Partial<PlatformRole>, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(PlatformRole)
      : AppDataSource.getRepository(PlatformRole);
    return repo.create(data);
  }

  saveRole(role: PlatformRole, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(PlatformRole)
      : AppDataSource.getRepository(PlatformRole);
    return repo.save(role);
  }

  findActivePermissions(manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(PlatformPermission)
      : AppDataSource.getRepository(PlatformPermission);
    return repo.findBy({
      status: PlatformPermissionStatus.ACTIVE,
      deletedAt: IsNull(),
    });
  }

  findPermissionByCode(code: string, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(PlatformPermission)
      : AppDataSource.getRepository(PlatformPermission);
    return repo.findOneBy({
      code,
      deletedAt: IsNull(),
    });
  }

  createPermission(
    data: Partial<PlatformPermission>,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(PlatformPermission)
      : AppDataSource.getRepository(PlatformPermission);
    return repo.create(data);
  }

  savePermission(
    permission: PlatformPermission,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(PlatformPermission)
      : AppDataSource.getRepository(PlatformPermission);
    return repo.save(permission);
  }

  findRolePermissionIds(roleId: string, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(PlatformRolePermission)
      : AppDataSource.getRepository(PlatformRolePermission);
    return repo.find({
      where: { roleId },
      select: { permissionId: true },
    });
  }

  createRolePermission(
    role: PlatformRole,
    permission: PlatformPermission,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(PlatformRolePermission)
      : AppDataSource.getRepository(PlatformRolePermission);
    return repo.create({
      role,
      roleId: role.id,
      permission,
      permissionId: permission.id,
    });
  }

  saveRolePermissions(
    mappings: PlatformRolePermission[],
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(PlatformRolePermission)
      : AppDataSource.getRepository(PlatformRolePermission);
    return repo.save(mappings);
  }

  assignRoleToUser(
    userId: string,
    roleId: string,
    manager?: EntityManager,
  ) {
    return this.getUserRepo(manager).update(
      { id: userId },
      { platformRoleId: roleId },
    );
  }

  savePasswordCredential(
    user: User,
    passwordHash: string,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(PasswordCredential)
      : AppDataSource.getRepository(PasswordCredential);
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
    const repo = manager
      ? manager.getRepository(UserEmail)
      : AppDataSource.getRepository(UserEmail);
    return repo.save(
      repo.create({
        user,
        userId: user.id,
        email,
        isPrimary: false,
      }),
    );
  }

  saveInvitation(
    user: User,
    tokenHash: string,
    expiresAt: Date,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(VerificationToken)
      : AppDataSource.getRepository(VerificationToken);
    const invitation = repo.create({
        user,
        userId: user.id,
        email: user.email,
        purpose: VerificationTokenPurpose.INVITE,
        tokenHash,
        expiresAt,
      }) as VerificationToken;
    return repo.save(invitation);
  }

  findInvitation(
    userId: string,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(VerificationToken)
      : AppDataSource.getRepository(VerificationToken);
    return repo.findOne({
      where: {
        userId,
        purpose: VerificationTokenPurpose.INVITE,
      },
      order: {
        createdAt: "DESC",
      },
    });
  }

  deleteInvitationsByUserId(
    userId: string,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(VerificationToken)
      : AppDataSource.getRepository(VerificationToken);
    return repo.delete({
      userId,
      purpose: VerificationTokenPurpose.INVITE,
    });
  }

  deleteInvitation(
    invitationId: string,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(VerificationToken)
      : AppDataSource.getRepository(VerificationToken);
    return repo.delete({ id: invitationId });
  }
}

export const superUserBootstrapRepository =
  new SuperUserBootstrapRepository();
