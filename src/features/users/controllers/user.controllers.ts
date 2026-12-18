import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { UserService } from "../services/user.services.js";
import {
    ICreateUser,
    IUpdateUser,
} from "../validations/user.validations.js";

export class UserController {

    constructor(private readonly service: UserService) { }

    createUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const { ...userData }: ICreateUser = req.body;
        const user = await this.service.create(userData);
        ApiResponse.success(res, { statusCode: 201, message: "User created", data:user,variable:"user" });
    });

    getAllUsers = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const query = req.query as FullQueryInterface;
        const {data,pagination} =await this.service.getAllUsers(query);
        ApiResponse.success(res,{statusCode:200,message:'User fethed',data:data,variable: "users",pagination})
    })

    getUserDetail = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const {id} = req.params
        const user = await this.service.getUserDetail(id as string);
        ApiResponse.success(res,{statusCode:200,message:'User fethed',data:user,variable: "user"})
    })

    updateUser = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const {...userData}:IUpdateUser = req.body;
        const {id} = req.params;
        const user = await this.service.update(userData,id as string)
        ApiResponse.success(res, {statusCode:200,message:'User Updated', data:user,variable: "user"})
    });

    deleteUser = asyncHandler(async (req:Request,res:Response):Promise<void>=>{
        const {id} = req.params;
        await this.service.delete(id as string)
        ApiResponse.success(res, {statusCode:200,message:'User Deleted'})
    });

    getAllUsersList = asyncHandler(async(req:Request,res:Response):Promise<void>=>{
        const query = req.query as FullQueryInterface;
        const {data,pagination} =await this.service.getAllUsersList(query);
        ApiResponse.success(res,{statusCode:200,message:'User fethed',data:data,variable: "users",pagination})
    })
}