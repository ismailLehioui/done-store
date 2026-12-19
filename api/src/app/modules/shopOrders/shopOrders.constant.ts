/** Delivery fee for all of Tunisia, in TND (override with SHIPPING_FEE_TND). */
export const SHIPPING_FEE = Number(process.env.SHIPPING_FEE_TND ?? 7);

export const MAX_ITEMS_PER_ORDER = 20;
export const MAX_QUANTITY_PER_LINE = 10;

export const GOVERNORATES = [
    "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa", "Jendouba", "Kairouan",
    "Kasserine", "Kébili", "Le Kef", "Mahdia", "La Manouba", "Médenine", "Monastir", "Nabeul",
    "Sfax", "Sidi Bouzid", "Siliana", "Sousse", "Tataouine", "Tozeur", "Tunis", "Zaghouan",
] as const;

export const SHOP_ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
