import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { ICreateTenant, IUpdateTenant } from "../validations/tenant.validations.js";
import { TenantService } from "../services/tenant.services.js";

export class TenantController {

    constructor(private readonly service: TenantService) { }

    createTenant = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const { ...tenantData }: ICreateTenant = req.body;
        const tenant = await this.service.create(tenantData);
        ApiResponse.success(res, { statusCode: 201, message: "Tenant created", data:tenant,variable:"tenant" });
    });

    getAllTenants = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const query = req.query as FullQueryInterface;
        const {data,pagination} =await this.service.getAllTenants(query);
        ApiResponse.success(res,{statusCode:200,message:'Tenant fethed',data:data,variable: "tenants",pagination})
    })

    getTenantDetail = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const {id} = req.params
        const tenant = await this.service.getTenantDetail(id as string);
        ApiResponse.success(res,{statusCode:200,message:'Tenant fethed',data:tenant,variable: "tenant"})
    })

    updateTenant = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const {...tenantData}:IUpdateTenant = req.body;
        const {id} = req.params;
        const tenant = await this.service.update(tenantData,id as string)
        ApiResponse.success(res, {statusCode:200,message:'Tenant Updated', data:tenant,variable: "tenant"})
    });

    deleteTenant = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const {id} = req.params;
        await this.service.delete(id as string)
        ApiResponse.success(res, {statusCode:200,message:'Tenant Deleted'})
    });

    getAllTenantsList = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const query = req.query as FullQueryInterface;
        const {data,pagination} =await this.service.getAllTenantsList(query);
        ApiResponse.success(res,{statusCode:200,message:'Tenant fethed',data:data,variable: "tenants",pagination})
    })
}