"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../hooks";
import { CartLine, hydrateShop, SHOP_STORAGE_KEY, ShopItem } from "../slice/shopSlice";

/** Loads the cart/favourites from localStorage once, then saves every change. Mount once (in the public header). */
const useShopPersistence = () => {
    const dispatch = useAppDispatch();
    const { hydrated, cart, favorites } = useAppSelector((state) => state.shop);

    useEffect(() => {
        let saved: { cart?: CartLine[]; favorites?: ShopItem[] } = {};
        try {
            saved = JSON.parse(window.localStorage.getItem(SHOP_STORAGE_KEY) || "{}");
        } catch (error) {
            console.error("Ignoring unreadable saved cart", error);
        }
        dispatch(hydrateShop({
            cart: Array.isArray(saved.cart) ? saved.cart : [],
            favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
        }));
    }, [dispatch]);

    useEffect(() => {
        if (hydrated) window.localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify({ cart, favorites }));
    }, [hydrated, cart, favorites]);
};

export default useShopPersistence;
