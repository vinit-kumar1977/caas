import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { FeatureCatalogService } from "../services/feature-catalog.services.js";
import { ICreateFeatureCatalog, IUpdateFeatureCatalog } from "../validations/feature-catalog.validations.js";

export class FeatureCatalogController {

    constructor(private readonly service: FeatureCatalogService) { }

    createFeatureCatalog = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const { ...featureCatalogData }: ICreateFeatureCatalog = req.body;
        const featureCatalog = await this.service.createFeatureCatalog(featureCatalogData);
        ApiResponse.success(res, { statusCode: 201, message: "Feature catalog created", data:featureCatalog,variable:"featureCatalog" });
    });

    getAllFeatureCatalogs = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const query = req.query as FullQueryInterface;
        const {data,pagination} =await this.service.getAllFeatureCatalogs(query);
        ApiResponse.success(res,{statusCode:200,message:'Feature catalogs fetched',data:data,variable: "featureCatalogs",pagination})
    })

    getFeatureCatalogDetail = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const {id} = req.params;
        const featureCatalog = await this.service.getFeatureCatalogById(id as string);
        ApiResponse.success(res,{statusCode:200,message:'Feature catalog fetched',data:featureCatalog,variable: "featureCatalog"})
    });

    updateFeatureCatalog = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const {...featureCatalogData}:IUpdateFeatureCatalog = req.body;
        const {id} = req.params;
        const featureCatalog = await this.service.update(featureCatalogData,id as string)
        ApiResponse.success(res, {statusCode:200,message:'Feature catalog Updated', data:featureCatalog,variable:"featureCatalog"})
    });

    deleteFeatureCatalog = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const {id} = req.params;
        await this.service.delete(id as string)
        ApiResponse.success(res, {statusCode:200,message:'Feature catalog Delete'})
    });

    getAllFeatureCatalogsList = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const query = req.query as FullQueryInterface;
        const {data,pagination} =await this.service.getAllFeatureCatalogsList(query);
        ApiResponse.success(res,{statusCode:200,message:'Feature catalogs fetched',data:data,variable: "featureCatalogs",pagination})
    })
}