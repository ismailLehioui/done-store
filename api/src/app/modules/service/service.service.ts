import { Prisma, Service, ServiceStatus, UserRole } from '@prisma/client';
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import { assertOwnerOrStaff, isStaff, pickFields } from "../../../shared/access";

/** Fields a customer may set on their own repair request (status, payment, technician stay staff-only). */
const CUSTOMER_SERVICE_FIELDS = ["appointment_date", "deviceType", "issueDescription", "deviceIssue", "img"] as const;
import httpStatus from "http-status";
import { CloudinaryHelper } from '../../../helpers/uploadHelper';
import { Request } from 'express';
import { UserInstance } from '../../../constant';
import { IPaginationOtpions } from '../../../interfaces/pagination';
import calculatePagination, { safeSortField } from '../../../shared/paginationHelper';
import { serviceSearchTermField } from './service.constant';
import { IGenericResponse } from '../../../interfaces/common';

const CreateService = async (req: Request): Promise<Service | null> => {
    const user = req.user;
    const rawData = parseServiceData(req.body.data);
    const data: any = isStaff(user) ? rawData : pickFields(rawData, CUSTOMER_SERVICE_FIELDS);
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
    const result = await prisma.service.create({
        data: data,
        include: {
            user: {
                select: UserInstance
            }
        }
    });
    return result;
}

/** Query-string filters are text: turn "true"/"false" into booleans and check the status. */
const BOOLEAN_FILTERS = new Set(['isPaid', 'isAppointmented', 'isReady', 'isFixed']);
const toFilterValue = (key: string, value: unknown) => {
    if (BOOLEAN_FILTERS.has(key)) {
        if (value !== 'true' && value !== 'false') throw new ApiError(httpStatus.BAD_REQUEST, `Filtre ${key} invalide`);
        return value === 'true';
    }
    if (key === 'status' && !Object.values(ServiceStatus).includes(value as ServiceStatus)) {
        throw new ApiError(httpStatus.BAD_REQUEST, 'Statut de réparation inconnu');
    }
    return value;
};

/** The repair form sends its fields as JSON in "data". */
const parseServiceData = (raw: unknown): Record<string, unknown> => {
    try {
        const data = typeof raw === 'string' ? JSON.parse(raw) : null;
        if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch { /* handled below */ }
    throw new ApiError(httpStatus.BAD_REQUEST, 'Données de la demande de réparation manquantes');
};

const getServices = async (
    user: any,
    filters: any,
    options: IPaginationOtpions
): Promise<IGenericResponse<Service[]>> => {
    const { limit, page, skip, sortOrder } = calculatePagination(options);
    const { searchTerm, ...filterData } = filters;
    const andConditions = [];

    if (searchTerm) {
        andConditions.push({
            OR: serviceSearchTermField.map((field) => ({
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
                [key]: { equals: toFilterValue(key, value) }
            }))
        });
    }
    const whereConditions: Prisma.ServiceWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};
    
    if (user.role === UserRole.customer) {
        const result = await prisma.service.findMany({
            where: {
                userId: user.id
            },
            include: {
                user: {
                    select: UserInstance
                }
            }
        })
        // customers get all their own requests: total = list length (no extra count query)
        return {
            meta: {
                total: result.length,
                page,
                limit
            },
            data: result
        };
    } else {
        const [result, total] = await Promise.all([prisma.service.findMany({
            skip,
            take: limit,
            include: {
                user: {
                    select : UserInstance
                }
            },
            where: whereConditions,
            orderBy: { [safeSortField(options.sortBy, ['createdAt', 'updatedAt', 'status', 'deviceType'])]: sortOrder }
        }), prisma.service.count({ where: whereConditions })]);
        return {
            meta: {
                total,
                page,
                limit
            },
            data: result
        };
    }

}

const getSingleService = async (id: string, user?: any): Promise<Service | null> => {
    const result = await prisma.service.findUnique({
        where: { id },
        include: {
            user: {
                select: UserInstance
            }
        }
    });
    if (result) assertOwnerOrStaff(user, result.userId);
    return result;
}

const deleteService = async (id: string, user?: any): Promise<Service | null> => {
    const existing = await prisma.service.findUnique({ where: { id }, select: { userId: true } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, 'Service not found');
    assertOwnerOrStaff(user, existing.userId);
    const result = await prisma.service.delete({
        where: { id }
    });
    return result;
}

const updateService = async (req: Request): Promise<Service | null> => {
    const file = req.file;
    const id = req.params.id;
    const user = req.user as any;
    const existing = await prisma.service.findUnique({ where: { id }, select: { userId: true } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, 'Service not found');
    assertOwnerOrStaff(user, existing.userId);
    const rawData = parseServiceData(req.body.data);
    const data: any = isStaff(user) ? rawData : pickFields(rawData, CUSTOMER_SERVICE_FIELDS);
    if(data.status === ServiceStatus.completed){
        data['isReady'] = true
        data['isFixed'] = true
    }
    if (file) {
        const uploadImage = await CloudinaryHelper.uploadFile(file);
        if (uploadImage) {
            data['img'] = uploadImage.secure_url
        } else {
            throw new ApiError(httpStatus.EXPECTATION_FAILED, 'Failed to Upload Image !')
        }
    }
    const result = await prisma.service.update({
        where: { id },
        data: data
    });
    return result;
}

export const ServicesService = {
    CreateService,
    getServices,
    updateService,
    deleteService,
    getSingleService
}