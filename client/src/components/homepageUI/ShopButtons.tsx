'use client';

import { message } from 'antd';
import { HeartFilled, HeartOutlined, ShoppingCartOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { addToCart, toggleFavorite, toShopItem } from '@/redux/slice/shopSlice';
import { Product } from '@/types/products';

/** Heart toggle for the favourites list. */
export const FavoriteButton = ({ product, className, activeClassName }: {
    product: Product; className?: string; activeClassName?: string;
}) => {
    const dispatch = useAppDispatch();
    const isFavorite = useAppSelector((state) => state.shop.favorites.some((item) => item.id === product.id));
    return (
        <button
            type="button"
            className={`${className ?? ''} ${isFavorite ? activeClassName ?? '' : ''}`}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`}
            onClick={() => dispatch(toggleFavorite(toShopItem(product)))}
        >
            {isFavorite ? <HeartFilled aria-hidden="true" /> : <HeartOutlined aria-hidden="true" />}
        </button>
    );
};

/** Adds one unit to the browser cart; disabled when out of stock. */
export const AddToCartButton = ({ product, className, label = 'Ajouter au panier', iconOnly = false }: {
    product: Product; className?: string; label?: string;
    /** Compact round button: cart icon only (label kept for screen readers). */
    iconOnly?: boolean;
}) => {
    const dispatch = useAppDispatch();
    const inStock = product.stock > 0;
    return (
        <button
            type="button"
            className={className}
            disabled={!inStock}
            aria-label={iconOnly ? (inStock ? `${label} : ${product.name}` : 'Épuisé') : undefined}
            title={iconOnly ? (inStock ? label : 'Épuisé') : undefined}
            onClick={() => {
                dispatch(addToCart(toShopItem(product)));
                message.success(`${product.name} ajouté au panier`);
            }}
        >
            <ShoppingCartOutlined aria-hidden="true" />
            {!iconOnly && (inStock ? label : 'Épuisé')}
        </button>
    );
};

/** Goes straight to checkout with this product in the cart (added once if it is not there yet). */
export const BuyNowButton = ({ product, className }: { product: Product; className?: string }) => {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const inCart = useAppSelector((state) => state.shop.cart.some((item) => item.id === product.id));
    return (
        <button
            type="button"
            className={className}
            disabled={product.stock <= 0}
            onClick={() => {
                if (!inCart) dispatch(addToCart(toShopItem(product)));
                router.push('/checkout');
            }}
        >
            <ThunderboltOutlined aria-hidden="true" /> Acheter maintenant
        </button>
    );
};
