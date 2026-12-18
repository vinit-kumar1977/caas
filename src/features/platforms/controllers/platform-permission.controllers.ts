import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { PlatformPermissionService } from "../services/platform-permission.services.js";
import {
  ICreatePlatformPermission,
  IUpdatePlatformPermission,
} from "../validations/platform-permission.validations.js";

export class PlatformPermissionController {
  constructor(private readonly service: PlatformPermissionService) {}

  createPermission = asyncHandler(async (req: Request, res: Response) => {
    const data: ICreatePlatformPermission = req.body;
    const permission = await this.service.createPermission(data);
    ApiResponse.success(res, {
      statusCode: 201,
      message: "Platform permission created",
      data: permission,
      variable: "permission",
    });
  });

  getAllPermissions = asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as FullQueryInterface;
    const { data, pagination } =
      await this.service.getAllPermissions(query);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform permissions fetched",
      data,
      variable: "permissions",
      pagination,
    });
  });

  getPermissionDetail = asyncHandler(
    async (req: Request, res: Response) => {
      const permission = await this.service.getPermissionById(
        req.params.id as string,
      );
      ApiResponse.success(res, {
        statusCode: 200,
        message: "Platform permission fetched",
        data: permission,
        variable: "permission",
      });
    },
  );

  updatePermission = asyncHandler(async (req: Request, res: Response) => {
    const data: IUpdatePlatformPermission = req.body;
    const permission = await this.service.updatePermission(
      req.params.id as string,
      data,
    );
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform permission updated",
      data: permission,
      variable: "permission",
    });
  });

  deletePermission = asyncHandler(async (req: Request, res: Response) => {
    await this.service.deletePermission(req.params.id as string);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform permission deleted",
    });
  });
}