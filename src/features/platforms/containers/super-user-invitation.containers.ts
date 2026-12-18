import { SuperUserInvitationController } from "../controllers/super-user-invitation.controllers.js";
import { SuperUserInvitationRepository } from "../repositories/super-user-invitation.repositoris.js";
import { SuperUserInvitationService } from "../services/super-user-invitation.services.js";

export function createSuperUserInvitationContainer() {
  const repository = new SuperUserInvitationRepository();
  const service = new SuperUserInvitationService(repository);
  const controller = new SuperUserInvitationController(service);
  return { controller };
}
