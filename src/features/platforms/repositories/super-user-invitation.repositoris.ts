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
import { User } from "../../users/entities/user.entities.js";
import { UserStatus } from "../../users/enums/user.enums.js";
import { ARGON2_OPTIONS } from "../../../common/utils/password.utils.js";

export class SuperUserInvitationRepository {
  private getTokenRepo(manager?: EntityManager): Repository<VerificationToken> {
    return manager
      ? manager.getRepository(VerificationToken)
      : AppDataSource.getRepository(VerificationToken);
  }

  findInvitationByHash(
    tokenHash: string,
    manager?: EntityManager,
  ) {
    return this.getTokenRepo(manager).findOne({
      where: {
        tokenHash,
        purpose: VerificationTokenPurpose.INVITE,
      },
      lock: manager ? { mode: "pessimistic_write" } : undefined,
    });
  }

  findUserById(id: string, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(User)
      : AppDataSource.getRepository(User);
    return repo.findOneBy({
      id,
      isPlatformUser: true,
      isSuperUser: true,
      deletedAt: IsNull(),
    });
  }

  updatePassword(
    userId: string,
    passwordHash: string,
    manager?: EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(PasswordCredential)
      : AppDataSource.getRepository(PasswordCredential);
    return repo.update(
      { userId },
      {
        passwordHash,
        hashParams: ARGON2_OPTIONS,
        updatedAt: new Date(),
      },
    );
  }

  activateUser(user: User, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(User)
      : AppDataSource.getRepository(User);
    user.status = UserStatus.ACTIVE;
    return repo.save(user);
  }

  verifyEmail(userId: string, manager?: EntityManager) {
    const repo = manager
      ? manager.getRepository(UserEmail)
      : AppDataSource.getRepository(UserEmail);
    return repo.update(
      { userId },
      {
        isPrimary: true,
        verifiedAt: new Date(),
      },
    );
  }

  deleteInvitation(id: string, manager?: EntityManager) {
    return this.getTokenRepo(manager).delete({ id });
  }
}

export const superUserInvitationRepository =
  new SuperUserInvitationRepository();
