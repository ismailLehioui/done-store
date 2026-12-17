import { z } from "zod";

/** Full replacement of the signed-in user's cart and favourites. */
export const syncShopSchema = z.object({
    cart: z.array(z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(99),
    })).max(100),
    favorites: z.array(z.string().uuid()).max(200),
});

export type SyncShopPayload = z.infer<typeof syncShopSchema>;
