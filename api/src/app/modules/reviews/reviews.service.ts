import { Reviews, UserRole } from "@prisma/client";
import prisma from "../../../shared/prisma";
import { UserInstance } from "../../../constant";
import { IBlogFilters } from "../blog/blog.interface";
import { IPaginationOtpions } from "../../../interfaces/pagination";
import { IGenericResponse } from "../../../interfaces/common";
import { assertOwnerOrStaff } from "../../../shared/access";
import ApiError from "../../errors/apiError";
import httpStatus from "http-status";
import calculatePagination, { safeSortField } from "../../../shared/paginationHelper";

/** Title and text only (trimmed, bounded); the author, id and dates are set by the server. */
const reviewText = (payload: any, partial: boolean) => {
    const data: { title?: string; description?: string } = {};
    const limits = { title: 120, description: 2000 } as const;
    for (const field of ['title', 'description'] as const) {
        const value = payload?.[field];
        if (value === undefined && partial) continue;
        if (typeof value !== 'string' || !value.trim() || value.trim().length > limits[field]) {
            throw new ApiError(httpStatus.BAD_REQUEST, `Avis invalide : ${field === 'title' ? 'titre' : 'texte'} requis (${limits[field]} caractères maximum)`);
        }
        data[field] = value.trim();
    }
    return data;
};

const createReview = async (user: any, payload: Reviews): Promise<Reviews> => {
    const result = await prisma.reviews.create({
        data: { ...reviewText(payload, false), userId: user.id } as Reviews,
    })
    return result
}

const getAllReviews = async (
    filters: IBlogFilters,
    options: IPaginationOtpions
): Promise<IGenericResponse<Reviews[]>> => {
    const { limit, page, skip, sortOrder } = calculatePagination(options);
    const { searchTerm, ...filterData } = filters;

    const andConditions = [];

    if (Object.keys(filterData).length > 0) {
        andConditions.push({
            AND: Object.entries(filterData).map(([key, value]) => ({
                [key]: { equals: value }
            }))
        });
    }

    if (searchTerm) {
        andConditions.push({
            OR: ['title', 'description'].map((field) => ({
                [field]: {
                    contains: searchTerm,
                    mode: 'insensitive'
                }
            }))
        })
    };
    const whereConditions = andConditions.length > 0 ? { AND: andConditions } : {};

    const [result, total] = await Promise.all([
        prisma.reviews.findMany({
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
        prisma.reviews.count({ where: whereConditions }),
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

/** A customer's own reviews (staff: all). Paginated (?page, ?limit, default 100), newest first. */
const getMyReviews = async (user: any, options: { page?: unknown; limit?: unknown } = {}) => {
    const { page, limit, skip } = calculatePagination({
        page: options.page as number,
        limit: (options.limit as number) || 100,
    });
    const where = user.role === UserRole.customer ? { userId: user.id } : {};
    const [data, total] = await Promise.all([
        prisma.reviews.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                user: {
                    select: UserInstance
                }
            }
        }),
        prisma.reviews.count({ where }),
    ]);
    return { meta: { page: page as number, limit: limit as number, total }, data };
}

const getReview = async (id: string): Promise<Reviews | null> => {
    const result = await prisma.reviews.findUnique({
        where: { id },
        include: {
            user: {
                select: UserInstance
            }
        }
    });
    return result;
}

const findOwnedReview = async (id: string, user: any) => {
    const existing = await prisma.reviews.findUnique({ where: { id }, select: { userId: true } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, 'Review not found');
    assertOwnerOrStaff(user, existing.userId);
};

const deleteReview = async (id: string, user?: any): Promise<Reviews | null> => {
    await findOwnedReview(id, user);
    const result = await prisma.reviews.delete({
        where: { id }
    });
    return result;
}

const updateReview = async (id: string, payload: Partial<Reviews>, user?: any): Promise<Reviews | null> => {
    await findOwnedReview(id, user);
    const result = await prisma.reviews.update({
        where: {
            id: id
        },
        data: reviewText(payload, true)
    })
    return result;
}

export const ReviewService = {
    createReview,
    getAllReviews,
    getReview,
    deleteReview,
    getMyReviews,
    updateReview
}