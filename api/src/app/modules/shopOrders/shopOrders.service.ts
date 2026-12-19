import { Prisma, ShopOrderStatus } from "@prisma/client";
import httpStatus from "http-status";
import calculatePagination from "../../../shared/paginationHelper";
import prisma from "../../../shared/prisma";
import ApiError from "../../errors/apiError";
import { SHIPPING_FEE, SHOP_ORDER_STATUSES } from "./shopOrders.constant";
import { CreateShopOrderInput } from "./shopOrders.validation";

const orderInclude = { items: { orderBy: { name: "asc" } } } satisfies Prisma.ShopOrderInclude;

/**
 * Creates an order paid on delivery. Prices, names and availability come from the database, never from the browser,
 * and stock is reserved in the same transaction (an order fails rather than overselling).
 */
const create = async (input: CreateShopOrderInput, userId?: string) => {
    const quantities = new Map<string, number>();
    for (const item of input.items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    const productIds = Array.from(quantities.keys());

    return prisma.$transaction(async (tx) => {
        const products = await tx.product.findMany({
            where: { id: { in: productIds }, isPublished: true, category: { isActive: true } },
            select: { id: true, name: true, price: true, images: true, stock: true },
        });
        if (products.length !== productIds.length) {
            throw new ApiError(httpStatus.BAD_REQUEST, "Un article de votre panier n'est plus disponible. Actualisez votre panier.");
        }

        let subtotal = new Prisma.Decimal(0);
        for (const product of products) {
            const quantity = quantities.get(product.id) as number;
            const reserved = await tx.product.updateMany({
                where: { id: product.id, stock: { gte: quantity } },
                data: { stock: { decrement: quantity } },
            });
            if (reserved.count === 0) {
                throw new ApiError(
                    httpStatus.CONFLICT,
                    product.stock > 0
                        ? `Stock insuffisant pour « ${product.name} » (il en reste ${product.stock}).`
                        : `« ${product.name} » est épuisé.`,
                );
            }
            subtotal = subtotal.plus(product.price.times(quantity));
        }

        const shippingFee = new Prisma.Decimal(SHIPPING_FEE);
        return tx.shopOrder.create({
            data: {
                userId: userId ?? null,
                email: input.email || null,
                firstName: input.firstName,
                lastName: input.lastName,
                phone: input.phone,
                address: input.address,
                city: input.city,
                governorate: input.governorate,
                postalCode: input.postalCode || null,
                note: input.note || null,
                subtotal,
                shippingFee,
                total: subtotal.plus(shippingFee),
                items: {
                    create: products.map((product) => ({
                        productId: product.id,
                        name: product.name,
                        image: product.images[0] ?? null,
                        unitPrice: product.price,
                        quantity: quantities.get(product.id) as number,
                    })),
                },
            },
            include: orderInclude,
        });
    });
};

const list = async (query: Record<string, unknown>) => {
    const { page, limit, skip } = calculatePagination(query);
    const status = SHOP_ORDER_STATUSES.includes(query.status as ShopOrderStatus) ? (query.status as ShopOrderStatus) : undefined;
    const search = typeof query.searchTerm === "string" ? query.searchTerm.trim().slice(0, 80) : "";
    const orderNumber = /^\d{1,9}$/.test(search) ? Number(search) : undefined;

    const where: Prisma.ShopOrderWhereInput = {
        ...(status && { status }),
        ...(search && {
            OR: [
                ...(orderNumber ? [{ orderNumber }] : []),
                { phone: { contains: search.replace(/\s/g, "") } },
                { firstName: { contains: search, mode: "insensitive" } },
                { lastName: { contains: search, mode: "insensitive" } },
                { city: { contains: search, mode: "insensitive" } },
            ],
        }),
    };

    const [data, total] = await Promise.all([
        prisma.shopOrder.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: orderInclude }),
        prisma.shopOrder.count({ where }),
    ]);
    return { meta: { page: page as number, limit: limit as number, total }, data };
};

const mine = async (userId: string) =>
    prisma.shopOrder.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, include: orderInclude });

const getById = async (id: string) => {
    const order = await prisma.shopOrder.findUnique({ where: { id }, include: orderInclude });
    if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Commande introuvable");
    return order;
};

/** A cancelled order gives its stock back and cannot be reopened (place a new order instead). */
const updateStatus = async (id: string, status: ShopOrderStatus) =>
    prisma.$transaction(async (tx) => {
        const order = await tx.shopOrder.findUnique({ where: { id }, include: { items: true } });
        if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Commande introuvable");
        if (order.status === status) return tx.shopOrder.findUniqueOrThrow({ where: { id }, include: orderInclude });
        if (order.status === ShopOrderStatus.cancelled) {
            throw new ApiError(httpStatus.CONFLICT, "Une commande annulée ne peut plus changer de statut");
        }
        if (status === ShopOrderStatus.cancelled) {
            for (const item of order.items) {
                if (!item.productId) continue;
                await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
            }
        }
        return tx.shopOrder.update({ where: { id }, data: { status }, include: orderInclude });
    });

export const ShopOrdersService = { create, list, mine, getById, updateStatus };
