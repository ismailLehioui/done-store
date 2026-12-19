import { IPaginationOtpions } from './../../../interfaces/pagination';
import { User, UserRole } from "@prisma/client";
import prisma from "../../../shared/prisma";
import { ICloudinaryResponse, IUpload } from "../../../interfaces/file";
import { Request } from "express";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import ApiError from "../../errors/apiError";
import httpStatus from "http-status";
import { IGenericResponse, IUser } from "../../../interfaces/common";
import { UserInstance } from "../../../constant";
import calculatePagination, { safeSortField } from '../../../shared/paginationHelper';
import { userFilterableField } from './users.constant';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';

type Actor = { id: string; role: UserRole; email?: string };

/** Never return password hashes. */
const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    address: true,
    profileImg: true,
    createdAt: true,
    updatedAt: true,
} as const;

const getAllUser = async (
    filters: any,
    options: IPaginationOtpions
): Promise<IGenericResponse<IUser[]>> => {
    const { limit, page, skip, sortOrder } = calculatePagination(options);
    const { searchTerm, ...filterData } = filters;

    const andConditions: Prisma.UserWhereInput[] = [];

    if (searchTerm) {
        andConditions.push({
            OR: userFilterableField.map((field) => ({
                [field]: {
                    contains: searchTerm,
                    mode: 'insensitive'
                },
            })),
        });
    }

    if (Object.keys(filterData).length > 0) {
        andConditions.push({
            AND: Object.entries(filterData).map(([key, value]) => ({
                [key]: value,
            })),
        });
    }

    const whereConditions = andConditions.length > 0 ? { AND: andConditions } : {};

    const [result, total] = await Promise.all([
        prisma.user.findMany({
            skip,
            take: limit,
            where: whereConditions,
            select: safeUserSelect,
            orderBy: { [safeSortField(options.sortBy, ['createdAt', 'name', 'email', 'role'])]: sortOrder },
        }),
        prisma.user.count({ where: whereConditions }),
    ]);

    return {
        meta: {
            page,
            limit,
            total,
        },
        data: result,
    };
};


const getSingleAllUser = async (id: string): Promise<IUser | null> => {
    const result = await prisma.user.findUnique({
        where: { id },
        select: UserInstance
    });
    return result;
}

/** Admins delete customers only; team members are removed from the team, never deleted here. */
const deleteUser = async (id: string, actor: Actor): Promise<User | null> => {
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!target) throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
    if (id === actor.id) throw new ApiError(httpStatus.FORBIDDEN, 'You cannot delete your own account here');
    if (target.role !== UserRole.customer) {
        throw new ApiError(httpStatus.FORBIDDEN, 'Remove the admin rights from the Team page first');
    }
    return prisma.user.delete({ where: { id } });
}

const updateUser = async (req: Request): Promise<IUser | null> => {
    const file = req.file as IUpload;
    const id = req.params.id as string;
    const actor = req.user as Actor;
    const isStaff = actor?.role === UserRole.admin || actor?.role === UserRole.super_admin;
    if (!actor || (actor.id !== id && !isStaff)) {
        throw new ApiError(httpStatus.FORBIDDEN, 'You can only update your own profile');
    }
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!target) throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
    if (actor.id !== id && target.role !== UserRole.customer && actor.role !== UserRole.super_admin) {
        throw new ApiError(httpStatus.FORBIDDEN, 'Only a super admin can edit another team member');
    }

    // Only profile fields can change here; roles change through the Team endpoints.
    const body = JSON.parse(req.body.data || "{}");
    const user: Prisma.UserUpdateInput = {};
    if (typeof body.name === 'string' && body.name.trim()) user.name = body.name.trim();
    if (typeof body.address === 'string') user.address = body.address;
    if (typeof body.email === 'string' && body.email.trim()) user.email = body.email.trim().toLowerCase();
    if (typeof body.password === 'string' && body.password) {
        if (body.password.length < 6) throw new ApiError(httpStatus.BAD_REQUEST, 'Password must have at least 6 characters');
        user.password = await bcrypt.hash(body.password, 12);
    }
    if (file) {
        const uploadImage: ICloudinaryResponse = await CloudinaryHelper.uploadFile(file);
        if (uploadImage) {
            user.profileImg = uploadImage.secure_url
        } else {
            throw new ApiError(httpStatus.EXPECTATION_FAILED, 'Failed to Update Image !!')
        }
    }
    const result = await prisma.user.update({
        where: { id },
        data: user,
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            address: true,
            profileImg: true,
            createdAt: true,
            updatedAt: true,
            reviews: true,
        }
    });
    return result;
}

/** Admins and super admins (the "Équipe" page). */
const getAdminUsers = async () => {
    return prisma.user.findMany({
        where: { role: { in: [UserRole.admin, UserRole.super_admin] } },
        select: safeUserSelect,
        orderBy: [{ role: 'desc' }, { createdAt: 'asc' }],
    });
}

/** Super admin only: give admin rights to an existing customer account, found by e-mail. */
const promoteToAdmin = async (email: string, actor: Actor) => {
    if (actor.role !== UserRole.super_admin) throw new ApiError(httpStatus.FORBIDDEN, 'Only a super admin can manage the team');
    const target = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, role: true } });
    if (!target) throw new ApiError(httpStatus.NOT_FOUND, 'Aucun compte avec cet e-mail. La personne doit d’abord s’inscrire.');
    if (target.role !== UserRole.customer) throw new ApiError(httpStatus.CONFLICT, 'Cette personne fait déjà partie de l’équipe.');
    return prisma.user.update({ where: { id: target.id }, data: { role: UserRole.admin }, select: safeUserSelect });
}

/** Super admin only: an admin goes back to a customer account (nothing is deleted). */
const revokeAdmin = async (id: string, actor: Actor) => {
    if (actor.role !== UserRole.super_admin) throw new ApiError(httpStatus.FORBIDDEN, 'Only a super admin can manage the team');
    if (id === actor.id) throw new ApiError(httpStatus.FORBIDDEN, 'Vous ne pouvez pas retirer vos propres droits.');
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!target) throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
    if (target.role === UserRole.super_admin) throw new ApiError(httpStatus.FORBIDDEN, 'Les droits d’un super admin ne peuvent pas être retirés ici.');
    if (target.role !== UserRole.admin) throw new ApiError(httpStatus.CONFLICT, 'Cette personne n’est pas administrateur.');
    return prisma.user.update({ where: { id }, data: { role: UserRole.customer }, select: safeUserSelect });
}

export const UserService = {
    getAllUser,
    deleteUser,
    getSingleAllUser,
    updateUser,
    getAdminUsers,
    promoteToAdmin,
    revokeAdmin
}