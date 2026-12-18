import { Request, Response } from "express";
import catchAsync from "../../../shared/catchAsync";
import { UserService } from "./users.service";
import sendResponse from "../../../shared/sendResponse";
import { User } from "@prisma/client";
import httpStatus from "http-status";
import { IUser } from "../../../interfaces/common";
import pick from "../../../shared/pick";
import { userSearchableField } from "./users.constant";
import ApiError from "../../errors/apiError";

const getAllUser = catchAsync(async (req: Request, res: Response) => {
    const filter = pick(req.query, userSearchableField);
    const options = pick(req.query, ['limit', 'page', 'sortBy', 'sortOrder'])
    
    const result = await UserService.getAllUser(filter, options);
    sendResponse(res, {
        statusCode: httpStatus.OK,
        message: "Users Retrieve Successfully",
        success: true,
        data: result
    })
})

const getSingleUser = catchAsync(async (req: Request, res: Response) => {
    const actor = req.user as { id: string; role: string };
    if (actor.role === 'customer' && actor.id !== req.params.id) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only view your own profile');
    }
    const result = await UserService.getSingleAllUser(req.params.id);
    sendResponse<IUser>(res, {
        statusCode: httpStatus.OK,
        message: "User Retrieve Successfully",
        success: true,
        data: result
    })
})

const getAdminUsers = catchAsync(async (req: Request, res: Response) => {
    const result = await UserService.getAdminUsers();
    sendResponse(res, {
        statusCode: httpStatus.OK,
        message: "Admin Retrieve Successfully",
        success: true,
        data: result
    })
})

const deleteUser = catchAsync(async (req: Request, res: Response) => {
    await UserService.deleteUser(req.params.id, req.user as any);
    sendResponse<User>(res, {
        statusCode: httpStatus.OK,
        message: 'User Deleted Successfully',
        success: true,
    })
})

const updateUser = catchAsync(async (req: Request, res: Response) => {
    const result = await UserService.updateUser(req);
    sendResponse<IUser>(res, {
        statusCode: httpStatus.OK,
        message: "User Updated Successfully",
        success: true
    })
})

const promoteToAdmin = catchAsync(async (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new ApiError(httpStatus.BAD_REQUEST, 'Adresse e-mail invalide');
    const data = await UserService.promoteToAdmin(email, req.user as any);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: 'Administrateur ajouté', data });
})

const revokeAdmin = catchAsync(async (req: Request, res: Response) => {
    const data = await UserService.revokeAdmin(req.params.id, req.user as any);
    sendResponse(res, { statusCode: httpStatus.OK, success: true, message: 'Droits administrateur retirés', data });
})

export const UserController = {
    promoteToAdmin,
    revokeAdmin,
    getAllUser,
    getSingleUser,
    updateUser,
    deleteUser,
    getAdminUsers
}
