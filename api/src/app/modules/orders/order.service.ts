import { Order, Prisma, ServiceStatus } from "@prisma/client";
import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import { assertOwnerOrStaff, isStaff } from "../../../shared/access";
import calculatePagination from "../../../shared/paginationHelper";

const toAmount = (value: unknown): number => {
    const amount = Math.round(Number(value) || 0);
    return amount > 0 ? amount : 0;
};

/** Staff creates the repair invoice. Total = hardware + software + technician bill (was hardware counted twice). */
const generateOrder = async (payload: any): Promise<Order> => {
    if (!payload?.serviceId) throw new ApiError(httpStatus.BAD_REQUEST, "serviceId is required");
    const service = await prisma.service.findUnique({ where: { id: payload.serviceId }, select: { id: true } });
    if (!service) throw new ApiError(httpStatus.NOT_FOUND, "Service not found");

    const hardware = toAmount(payload.hardware);
    const software = toAmount(payload.software);
    const technician_bill = toAmount(payload.technician_bill);
    const totalAmount = hardware + software + technician_bill;

    return prisma.$transaction(async (tx) => {
        await tx.service.update({
            where: { id: service.id },
            data: { status: ServiceStatus.payment_pending },
        });
        return tx.order.create({
            data: {
                serviceId: service.id,
                hardware,
                software,
                technician_bill,
                totalAmount,
                tax: Math.round((totalAmount * 15) / 100),
                parts: typeof payload.parts === "string" ? payload.parts : null,
                oversarbation: typeof payload.oversarbation === "string" ? payload.oversarbation : null,
            },
        });
    });
};

/** Customers see the invoices of their own repairs, staff all of them. Paginated (?page, ?limit, default 100). */
const orders = async (user: any, options: { page?: unknown; limit?: unknown }) => {
    const { page, limit, skip } = calculatePagination({
        page: options.page as number,
        limit: (options.limit as number) || 100,
    });
    const where: Prisma.OrderWhereInput = isStaff(user) ? {} : { service: { userId: user.id } };
    const [data, total] = await Promise.all([
        prisma.order.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" } }),
        prisma.order.count({ where }),
    ]);
    return { meta: { page: page as number, limit: limit as number, total }, data };
};

const order = async (id: string, user: any): Promise<Order | null> => {
    const result = await prisma.order.findUnique({
        where: { id },
        include: { service: { select: { userId: true } } },
    });
    if (!result) return null;
    assertOwnerOrStaff(user, result.service.userId);
    const { service, ...invoice } = result;
    return invoice;
};

const getOrderByService = async (serviceId: string, user: any): Promise<Order | null> => {
    const service = await prisma.service.findUnique({ where: { id: serviceId }, select: { userId: true } });
    if (!service) return null;
    assertOwnerOrStaff(user, service.userId);
    return prisma.order.findFirst({ where: { serviceId }, orderBy: { createdAt: "desc" } });
};

const deleteOrder = async (id: string): Promise<Order | null> => {
    const result = await prisma.order.delete({
        where: { id }
    });
    return result;
};

/** Staff records a repair invoice as paid (customers pay in the shop). Idempotent. */
const markPaid = async (id: string): Promise<Order> => {
    const invoice = await prisma.order.findUnique({ where: { id } });
    if (!invoice) throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found");
    if (invoice.isPaid) return invoice;

    return prisma.$transaction(async (tx) => {
        const paid = await tx.order.update({ where: { id }, data: { isPaid: true } });
        await tx.service.update({ where: { id: invoice.serviceId }, data: { isPaid: true } });
        return paid;
    });
};

export const OrdersServices = {
    generateOrder,
    order,
    orders,
    deleteOrder,
    markPaid,
    getOrderByService
}
