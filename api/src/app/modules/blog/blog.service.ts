import { Blogs, Prisma } from "@prisma/client";
import prisma from "../../../shared/prisma";
import { Request } from "express";
import { CloudinaryHelper } from "../../../helpers/uploadHelper";
import ApiError from "../../errors/apiError";
import httpStatus from "http-status";
import { UserInstance } from "../../../constant";
import { IPaginationOtpions } from "../../../interfaces/pagination";
import { IBlogFilters, blogSearchablFields } from "./blog.interface";
import calculatePagination, { safeSortField } from "../../../shared/paginationHelper";
import { IGenericResponse } from "../../../interfaces/common";

/** Only these fields come from the client; the author and timestamps are set by the server. */
const parseBlogData = (raw: unknown, partial: boolean): { title?: string; description?: string } => {
    let body: Record<string, unknown>;
    try {
        body = typeof raw === 'string' ? JSON.parse(raw) : null;
    } catch {
        body = null as never;
    }
    if (!body || typeof body !== 'object') throw new ApiError(httpStatus.BAD_REQUEST, 'Données de l’article manquantes');
    const data: { title?: string; description?: string } = {};
    for (const field of ['title', 'description'] as const) {
        const value = body[field];
        if (typeof value === 'string' && value.trim()) data[field] = value.trim();
        else if (!partial) throw new ApiError(httpStatus.BAD_REQUEST, 'Titre et texte de l’article requis');
    }
    return data;
};

const createBlog = async (req: Request): Promise<Blogs> => {
    const user = req.user;
    const data: Record<string, unknown> = parseBlogData(req.body.data, false);
    const file = req.file;

    if (file) {
        const uploadImage = await CloudinaryHelper.uploadFile(file);
        if (uploadImage) {
            data['img'] = uploadImage.secure_url
        } else {
            throw new ApiError(httpStatus.EXPECTATION_FAILED, 'Failed to Upload Image !')
        }
    }
    if (user) {
        data['userId'] = user.id
    }
    const result = await prisma.blogs.create({
        data: data as Prisma.BlogsUncheckedCreateInput,
    })
    return result
}
const getAllBlogs = async (
    filters: IBlogFilters,
    options: IPaginationOtpions
): Promise<IGenericResponse<Blogs[]>> => {
    const { limit, page, skip, sortOrder } = calculatePagination(options);
    const { searchTerm, ...filterData } = filters;

    const andConditions = [];
    if (searchTerm) {
        andConditions.push({
            OR: blogSearchablFields.map((field) => ({
                [field]: {
                    contains: searchTerm,
                    mode: 'insensitive'
                }
            }))
        })
    };
    if (Object.keys(filterData).length > 0) {
        andConditions.push({
            AND: Object.entries(filterData).map(([key, value]) => ({
                [key]: { equals: value }
            }))
        });
    }
    const whereConditions = andConditions.length > 0 ? { AND: andConditions } : {};

    const [result, total] = await Promise.all([
        prisma.blogs.findMany({
            skip,
            take: limit,
            where: whereConditions,
            include: {
                user: {
                    select: UserInstance
                }
            },
            orderBy: { [safeSortField(options.sortBy, ['createdAt', 'title'])]: sortOrder }
        }),
        prisma.blogs.count({ where: whereConditions }),
    ]);

    return {
        meta: {
            page,
            limit,
            total
        },
        data: result
    }
}

const getBlog = async (id: string): Promise<Blogs | null> => {
    const result = await prisma.blogs.findUnique({
        where: { id },
        include: {
            user: {
                select: UserInstance
            }
        }
    });
    return result;
}

const deleteBlog = async (id: string): Promise<Blogs | null> => {
    const result = await prisma.blogs.delete({
        where: { id }
    });
    return result;
}

const updateBlog = async (req: Request): Promise<Blogs | null> => {
    const data: Partial<Blogs> = parseBlogData(req.body.data, true);
    const file = req.file;
    const id = req.params.id;

    if (file) {
        const uploadImage = await CloudinaryHelper.uploadFile(file);
        if (uploadImage) {
            data['img'] = uploadImage.secure_url
        } else {
            throw new ApiError(httpStatus.EXPECTATION_FAILED, 'Failed to Upload Image !')
        }
    }
    const result = await prisma.blogs.update({
        where: {
            id: id
        },
        data: data
    })
    return result;
}

export const BlogService = {
    createBlog,
    getAllBlogs,
    getBlog,
    deleteBlog,
    updateBlog
}