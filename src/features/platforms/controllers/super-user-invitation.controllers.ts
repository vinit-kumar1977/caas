import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { SuperUserInvitationService } from "../services/super-user-invitation.services.js";
import { IAcceptSuperUserInvitation } from "../validations/platform-user.validations.js";

export class SuperUserInvitationController {
  constructor(private readonly service: SuperUserInvitationService) {}

  accept = asyncHandler(async (req: Request, res: Response) => {
    const data: IAcceptSuperUserInvitation = req.body;
    await this.service.accept(data);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Superuser password created. You can now login.",
    });
  });
}
