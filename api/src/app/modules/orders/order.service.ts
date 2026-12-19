import { Order, Prisma, ServiceStatus } from "@prisma/client";
import httpStatus from "http-status";
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import { assertOwnerOrStaff, isStaff } from "../../../shared/access";
import calculatePagination from "../../../shared/paginationHelper";
import { stripe } from "../payment/payment.service";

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

/**
 * Called after Stripe checkout. The browser only sends the checkout session id (invoiceNumber):
 * the API asks Stripe whether it is paid and which invoice it belongs to (metadata.orderId).
 * Idempotent: an already paid invoice is returned unchanged.
 */
const updateOrder = async (user: any, payload: any): Promise<Order> => {
    const sessionId = typeof payload?.invoiceNumber === "string" ? payload.invoiceNumber : "";
    if (!sessionId) throw new ApiError(httpStatus.BAD_REQUEST, "invoiceNumber (checkout session id) is required");

    let session: any;
    try {
        session = await stripe.checkout.sessions.retrieve(sessionId);
    } catch {
        throw new ApiError(httpStatus.BAD_REQUEST, "Unknown payment session");
    }
    if (session?.payment_status !== "paid") throw new ApiError(httpStatus.PAYMENT_REQUIRED, "Payment not completed");
    const orderId = session.metadata?.orderId;
    if (!orderId) throw new ApiError(httpStatus.BAD_REQUEST, "Payment session is not linked to an invoice");

    const invoice = await prisma.order.findUnique({
        where: { id: orderId },
        include: { service: { select: { userId: true } } },
    });
    if (!invoice) throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found");
    assertOwnerOrStaff(user, invoice.service.userId);
    const { service, ...current } = invoice;
    if (current.isPaid) return current;

    return prisma.$transaction(async (tx) => {
        const paid = await tx.order.update({
            where: { id: current.id },
            data: { isPaid: true, invoiceNumber: sessionId },
        });
        await tx.service.update({
            where: { id: current.serviceId },
            data: {
                isPaid: true,
                isReady: true,
                isFixed: true,
                status: ServiceStatus.ready_for_pickup,
            },
        });
        return paid;
    });
};

export const OrdersServices = {
    generateOrder,
    order,
    orders,
    deleteOrder,
    updateOrder,
    getOrderByService
}
