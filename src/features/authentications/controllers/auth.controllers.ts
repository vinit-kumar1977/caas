import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { AuthenticationService } from "../services/auth.services.js";
import { IAuthentication } from "../validations/auth.validations.js";

export class AuthenticationController {

    constructor(private readonly service: AuthenticationService) { }

    login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const { ...loginData }: IAuthentication = req.body;
        const user = await this.service.login(loginData);
        ApiResponse.success(res, { statusCode: 200, message: "Login successful", data: user });
    });

}