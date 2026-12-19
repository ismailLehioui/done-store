import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { MAX_QUANTITY_PER_LINE } from "@/constants/shop";
import { Product } from "@/types/products";

/** Minimal product snapshot kept in the browser for the cart and favourites (no server-side cart exists). */
export interface ShopItem {
    id: string;
    slug: string;
    name: string;
    price: number;
    oldPrice?: number | null;
    promoEndsAt?: string | null;
    image?: string;
    stock: number;
}

export interface CartLine extends ShopItem {
    quantity: number;
}

interface ShopState {
    hydrated: boolean;
    cart: CartLine[];
    favorites: ShopItem[];
}

export const SHOP_STORAGE_KEY = "donetech-shop";

const initialState: ShopState = { hydrated: false, cart: [], favorites: [] };

export const toShopItem = (
    product: Pick<Product, "id" | "slug" | "name" | "price" | "oldPrice" | "promoEndsAt" | "images" | "stock">,
): ShopItem => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    price: Number(product.price),
    oldPrice: product.oldPrice ? Number(product.oldPrice) : null,
    promoEndsAt: product.promoEndsAt ?? null,
    image: product.images?.[0],
    stock: product.stock,
});

/** 1 ≤ quantity ≤ stock, and never above what one order line accepts on the API. */
export const clampQuantity = (quantity: number, stock: number) =>
    Math.max(1, Math.min(quantity, Math.max(stock, 1), MAX_QUANTITY_PER_LINE));

const shopSlice = createSlice({
    name: "shop",
    initialState,
    reducers: {
        hydrateShop: (state, action: PayloadAction<Pick<ShopState, "cart" | "favorites">>) => {
            state.cart = action.payload.cart;
            state.favorites = action.payload.favorites;
            state.hydrated = true;
        },
        addToCart: (state, action: PayloadAction<ShopItem>) => {
            const line = state.cart.find((item) => item.id === action.payload.id);
            if (line) line.quantity = clampQuantity(line.quantity + 1, action.payload.stock);
            else state.cart.push({ ...action.payload, quantity: 1 });
        },
        setCartQuantity: (state, action: PayloadAction<{ id: string; quantity: number }>) => {
            const line = state.cart.find((item) => item.id === action.payload.id);
            if (line) line.quantity = clampQuantity(action.payload.quantity, line.stock);
        },
        removeFromCart: (state, action: PayloadAction<string>) => {
            state.cart = state.cart.filter((item) => item.id !== action.payload);
        },
        clearCart: (state) => {
            state.cart = [];
        },
        toggleFavorite: (state, action: PayloadAction<ShopItem>) => {
            const exists = state.favorites.some((item) => item.id === action.payload.id);
            state.favorites = exists
                ? state.favorites.filter((item) => item.id !== action.payload.id)
                : [action.payload, ...state.favorites];
        },
    },
});

export const { hydrateShop, addToCart, setCartQuantity, removeFromCart, clearCart, toggleFavorite } = shopSlice.actions;
export default shopSlice.reducer;
