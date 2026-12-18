import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { PlatformRoleService } from "../services/platform-role.services.js";
import {
  ICreatePlatformRole,
  IUpdatePlatformRole,
} from "../validations/pltform-role.validations.js";

export class PlatformRoleController {
  constructor(private readonly service: PlatformRoleService) {}

  createRole = asyncHandler(async (req: Request, res: Response) => {
    const data: ICreatePlatformRole = req.body;
    const role = await this.service.createRole(data);
    ApiResponse.success(res, {
      statusCode: 201,
      message: "Platform role created",
      data: role,
      variable: "role",
    });
  });

  getAllRoles = asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as FullQueryInterface;
    const { data, pagination } = await this.service.getAllRoles(query);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform roles fetched",
      data,
      variable: "roles",
      pagination,
    });
  });

  getRoleDetail = asyncHandler(async (req: Request, res: Response) => {
    const detail = await this.service.getRoleById(req.params.id as string);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform role fetched",
      data: detail,
      variable: "role",
    });
  });

  updateRole = asyncHandler(async (req: Request, res: Response) => {
    const data: IUpdatePlatformRole = req.body;
    const role = await this.service.updateRole(
      req.params.id as string,
      data,
    );
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform role updated",
      data: role,
      variable: "role",
    });
  });

  deleteRole = asyncHandler(async (req: Request, res: Response) => {
    await this.service.deleteRole(req.params.id as string);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Platform role deleted",
    });
  });

  replaceRolePermissions = asyncHandler(
    async (req: Request, res: Response) => {
      const rolePermissions =
        await this.service.replaceRolePermissions(
          req.params.id as string,
          req.body.permissionIds,
        );
      ApiResponse.success(res, {
        statusCode: 200,
        message: "Platform role permissions updated",
        data: rolePermissions,
        variable: "rolePermissions",
      });
    },
  );
}