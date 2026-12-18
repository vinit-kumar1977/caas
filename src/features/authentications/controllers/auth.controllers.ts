import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { AuthService } from "../services/auth.services.js";
import { ILogin } from "../validations/auth.validations.js";

export class AuthController {

    constructor(private readonly service: AuthService) { }

    login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const { ...loginData }: ILogin = req.body;
        const product = await this.service.login(loginData);
        ApiResponse.success(res, { statusCode: 201, message: "Product created", data:product,variable:"product" });
    });

}