import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { PlatformUserService } from "../services/platform-user.services.js";
import {
  ICreatePlatformUser,
  IUpdatePlatformUser,
} from "../validations/platform-user.validations.js";

export class PlatformUserController {
  constructor(private readonly service: PlatformUserService) {}

  create = asyncHandler(async (req: Request, res: Response) => {
    const data: ICreatePlatformUser = req.body;
    const user = await this.service.create(data);
    ApiResponse.success(res, {
      statusCode: 201,
      message: "Platform user created",
      data: user,
      variable: "user",
    });
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as FullQueryInterface;
    const { data, pagination } = await this.service.getAll(query);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform users fetched",
      data,
      variable: "users",
      pagination,
    });
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const user = await this.service.getById(req.params.id as string);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform user fetched",
      data: user,
      variable: "user",
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const data: IUpdatePlatformUser = req.body;
    const user = await this.service.update(req.params.id as string, data);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform user updated",
      data: user,
      variable: "user",
    });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    await this.service.delete(req.params.id as string);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform user deleted",
    });
  });
}
