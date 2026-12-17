import { Product } from "@/types/products";

export const formatPrice = (price: number | string) =>
    new Intl.NumberFormat("fr-TN", { style: "currency", currency: "TND" }).format(Number(price));

export interface ActivePromo {
    oldPrice: number;
    percent: number;
    endsAt: Date | null;
}

/** Returns the promotion only while it is valid: old price above price and end date not passed. */
export const getActivePromo = (product: Pick<Product, "price" | "oldPrice" | "promoEndsAt">): ActivePromo | null => {
    const price = Number(product.price);
    const oldPrice = Number(product.oldPrice);
    if (!product.oldPrice || !(oldPrice > price)) return null;

    const endsAt = product.promoEndsAt ? new Date(product.promoEndsAt) : null;
    if (endsAt && endsAt.getTime() <= Date.now()) return null;

    return { oldPrice, percent: Math.round(((oldPrice - price) / oldPrice) * 100), endsAt };
};
