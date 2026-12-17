import prisma from "../../../shared/prisma";
import { SyncShopPayload } from "./shop.validation";

const productSelect = {
    id: true, name: true, slug: true, price: true, oldPrice: true, promoEndsAt: true, images: true, stock: true,
} as const;

/** Cart and favourites of one user; unpublished products are left out. */
const getMine = async (userId: string) => {
    const [cart, favorites] = await Promise.all([
        prisma.cartItem.findMany({
            where: { userId, product: { isPublished: true } },
            select: { quantity: true, product: { select: productSelect } },
            orderBy: { createdAt: "asc" },
        }),
        prisma.favorite.findMany({
            where: { userId, product: { isPublished: true } },
            select: { product: { select: productSelect } },
            orderBy: { createdAt: "desc" },
        }),
    ]);
    return {
        cart: cart.map(({ quantity, product }) => ({ ...product, quantity: Math.min(quantity, Math.max(product.stock, 1)) })),
        favorites: favorites.map(({ product }) => product),
    };
};

/** Replaces the user's saved cart and favourites with the browser state. Unknown/unpublished products are ignored. */
const replaceMine = async (userId: string, payload: SyncShopPayload) => {
    const ids = Array.from(new Set([...payload.cart.map((line) => line.productId), ...payload.favorites]));
    const published = new Set((await prisma.product.findMany({
        where: { id: { in: ids }, isPublished: true },
        select: { id: true },
    })).map((product) => product.id));

    const cart = new Map<string, number>();
    payload.cart.forEach(({ productId, quantity }) => {
        if (published.has(productId)) cart.set(productId, quantity);
    });
    const favorites = Array.from(new Set(payload.favorites.filter((id) => published.has(id))));

    await prisma.$transaction([
        prisma.cartItem.deleteMany({ where: { userId } }),
        prisma.favorite.deleteMany({ where: { userId } }),
        prisma.cartItem.createMany({ data: Array.from(cart, ([productId, quantity]) => ({ userId, productId, quantity })) }),
        prisma.favorite.createMany({ data: favorites.map((productId) => ({ userId, productId })) }),
    ]);
    return getMine(userId);
};

export const ShopService = { getMine, replaceMine };
