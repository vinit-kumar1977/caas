import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { TenantProductService } from "../services/tenant-product.services.js";
import { ICreateTenantProduct, IUpdateTenantProduct } from "../validations/tenant-product.validations.js";

export class TenantProductController {

    constructor(private readonly service: TenantProductService) { }

    createTenantProduct = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const productIds : ICreateTenantProduct = req.body;
        const { id } = req.params;
        const tenantProduct = await this.service.create(id as string, productIds);
        ApiResponse.success(res, { statusCode: 201, message: "Tenant Product created", data:tenantProduct,variable:"tenantProduct" });
    });

    getAllTenantProducts = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const {id} = req.params;
        const tenantProducts =await this.service.getAllTenantProducts(id as string);
        ApiResponse.success(res,{statusCode:200,message:'Tenant Products fetched',data:tenantProducts,variable: "tenantProducts"})
    });

    updateTenantProduct = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const productIds:IUpdateTenantProduct = req.body;
        const {id} = req.params;
        const tenantProduct = await this.service.update(id as string,productIds);
        ApiResponse.success(res, {statusCode:200,message:'Tenant Product Updated', data:tenantProduct,variable: "tenantProduct"})
    });

}