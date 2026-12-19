/** Delivery fee shown at checkout (the API computes the real total with the same value). */
export const SHIPPING_FEE = 7;

/** Same limit as the API (MAX_QUANTITY_PER_LINE): more than this per product is ordered by phone. */
export const MAX_QUANTITY_PER_LINE = 10;

export const ORDER_PHONE_DISPLAY = '52 548 570';
export const ORDER_PHONE_LINK = 'tel:+21652548570';

export const GOVERNORATES = [
    'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
    'Kasserine', 'Kébili', 'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul',
    'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
] as const;

export type ShopOrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export const SHOP_ORDER_STATUS: Record<ShopOrderStatus, { label: string; color: string }> = {
    pending: { label: 'Nouvelle', color: 'gold' },
    confirmed: { label: 'Confirmée', color: 'blue' },
    shipped: { label: 'Expédiée', color: 'purple' },
    delivered: { label: 'Livrée', color: 'green' },
    cancelled: { label: 'Annulée', color: 'red' },
};

/** Display form of an order number, e.g. 12 -> DT-1012. */
export const formatOrderNumber = (orderNumber: number) => `DT-${1000 + orderNumber}`;
