"use client";

import { useEffect, useRef } from "react";
import { useLazyGetMyShopQuery, useSaveMyShopMutation } from "../api/shopApi";
import { useAppDispatch, useAppSelector } from "../hooks";
import { CartLine, hydrateShop, SHOP_STORAGE_KEY, ShopItem, toShopItem } from "../slice/shopSlice";

const readLocal = (): { cart: CartLine[]; favorites: ShopItem[] } => {
    try {
        const saved = JSON.parse(window.localStorage.getItem(SHOP_STORAGE_KEY) || "{}");
        return {
            cart: Array.isArray(saved.cart) ? saved.cart : [],
            favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
        };
    } catch (error) {
        console.error("Ignoring unreadable saved cart", error);
        return { cart: [], favorites: [] };
    }
};

/**
 * Keeps the cart/favourites in localStorage and, for a signed-in user, in the database:
 * on sign-in the browser and saved lists are merged, then every change is saved (debounced).
 * Mount once (in the public header).
 */
const useShopPersistence = () => {
    const dispatch = useAppDispatch();
    const { hydrated, cart, favorites } = useAppSelector((state) => state.shop);
    const userId = useAppSelector((state) => state.auth.user?.id || "");
    const [fetchMyShop] = useLazyGetMyShopQuery();
    const [saveMyShop] = useSaveMyShopMutation();
    const syncedUser = useRef("");

    // 1. browser copy
    useEffect(() => {
        dispatch(hydrateShop(readLocal()));
    }, [dispatch]);

    // 2. merge with the account once signed in; forget the account's lists on sign-out
    useEffect(() => {
        if (!hydrated) return;
        if (!userId) {
            if (syncedUser.current) {
                syncedUser.current = "";
                dispatch(hydrateShop({ cart: [], favorites: [] }));
            }
            return;
        }
        if (syncedUser.current === userId) return;

        let cancelled = false;
        fetchMyShop()
            .unwrap()
            .then((saved) => {
                if (cancelled) return;
                const local = readLocal();
                const mergedCart = new Map<string, CartLine>();
                saved.cart.forEach((line) => mergedCart.set(line.id, { ...toShopItem(line), quantity: line.quantity }));
                local.cart.forEach((line) => {
                    const existing = mergedCart.get(line.id);
                    mergedCart.set(line.id, existing ? { ...existing, quantity: Math.max(existing.quantity, line.quantity) } : line);
                });
                const mergedFavorites = new Map<string, ShopItem>();
                saved.favorites.forEach((product) => mergedFavorites.set(product.id, toShopItem(product)));
                local.favorites.forEach((item) => { if (!mergedFavorites.has(item.id)) mergedFavorites.set(item.id, item); });

                syncedUser.current = userId;
                dispatch(hydrateShop({ cart: Array.from(mergedCart.values()), favorites: Array.from(mergedFavorites.values()) }));
            })
            .catch((error) => console.error("Could not load the saved cart", error));
        return () => { cancelled = true; };
    }, [hydrated, userId, fetchMyShop, dispatch]);

    // 3. save every change locally, and to the account when synced
    useEffect(() => {
        if (!hydrated) return;
        window.localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify({ cart, favorites }));
        if (!userId || syncedUser.current !== userId) return;

        const timer = window.setTimeout(() => {
            saveMyShop({
                cart: cart.map((line) => ({ productId: line.id, quantity: line.quantity })),
                favorites: favorites.map((item) => item.id),
            }).unwrap().catch((error) => console.error("Could not save the cart", error));
        }, 600);
        return () => window.clearTimeout(timer);
    }, [hydrated, cart, favorites, userId, saveMyShop]);
};

export default useShopPersistence;
