import { createHash } from "node:crypto";
import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { hashPassword } from "../../../common/utils/password.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import {
  superUserInvitationRepository,
  SuperUserInvitationRepository,
} from "../repositories/super-user-invitation.repositoris.js";

export interface AcceptSuperUserInvitationInput {
  token: string;
  password: string;
}

export class SuperUserInvitationService {
  constructor(
    private readonly repo: SuperUserInvitationRepository =
      superUserInvitationRepository,
  ) {}

  async accept(input: AcceptSuperUserInvitationInput): Promise<void> {
    try {
      const tokenHash = createHash("sha256")
        .update(input.token)
        .digest("hex");

      await AppDataSource.transaction(async (manager: EntityManager) => {
        const invitation = await this.repo.findInvitationByHash(
          tokenHash,
          manager,
        );
        if (!invitation) {
          throw new AppError("Invitation is invalid or already used.", 400);
        }
        if (invitation.expiresAt.getTime() <= Date.now()) {
          throw new AppError("Invitation has expired.", 400);
        }

        const user = await this.repo.findUserById(
          invitation.userId,
          manager,
        );
        if (!user) {
          throw new AppError("Superuser account was not found.", 404);
        }

        const passwordHash = await hashPassword(input.password);
        await this.repo.updatePassword(user.id, passwordHash, manager);
        await this.repo.activateUser(user, manager);
        await this.repo.verifyEmail(user.id, manager);
        await this.repo.deleteInvitation(invitation.id, manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const superUserInvitationService =
  new SuperUserInvitationService();
