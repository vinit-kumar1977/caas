import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { createSuperUserInvitationContainer } from "../containers/super-user-invitation.containers.js";
import { acceptSuperUserInvitationSchema } from "../validations/platform-user.validations.js";

const routes = Router();
const { controller } = createSuperUserInvitationContainer();

routes.post(
  "/accept",
  validateRequest({ body: acceptSuperUserInvitationSchema }),
  controller.accept,
);

export default routes;
