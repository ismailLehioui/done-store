import { Product } from "@/types/products";
import { baseApi } from "./baseApi";

type ShopProduct = Pick<Product, "id" | "name" | "slug" | "price" | "oldPrice" | "promoEndsAt" | "images" | "stock">;

export interface SavedShop {
    cart: (ShopProduct & { quantity: number })[];
    favorites: ShopProduct[];
}

export interface SaveShopPayload {
    cart: { productId: string; quantity: number }[];
    favorites: string[];
}

/** Signed-in user's cart and favourites, stored on the API. */
const shopApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        getMyShop: build.query<SavedShop, void>({
            query: () => ({ url: "/shop/me", method: "GET" }),
            keepUnusedDataFor: 0,
        }),
        saveMyShop: build.mutation<SavedShop, SaveShopPayload>({
            query: (data) => ({ url: "/shop/me", method: "PUT", data }),
        }),
    }),
});

export const { useLazyGetMyShopQuery, useSaveMyShopMutation } = shopApi;
