import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { AuthenticationService, LoginContext } from "../services/auth.services.js";
import { IAuthentication } from "../validations/auth.validations.js";

export class AuthenticationController {

    constructor(private readonly service: AuthenticationService) { }

    login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const { ...loginData }: IAuthentication = req.body;
        const context: LoginContext = {
            ip: req.ip ?? null,
            userAgent: req.get("user-agent") ?? null,
            location: loginData.location ?? req.get("x-location") ?? null,
            deviceFingerprint:
                loginData.deviceFingerprint ?? req.get("x-device-fingerprint") ?? null,
        };
        const result = await this.service.login(loginData, context);
        ApiResponse.success(res, {
            statusCode: 200,
            message: "Login successful",
            item: result,
        });
    });

}