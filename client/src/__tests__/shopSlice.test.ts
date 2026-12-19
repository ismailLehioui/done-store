import { describe, expect, it } from 'vitest';
import { MAX_QUANTITY_PER_LINE } from '@/constants/shop';
import reducer, {
    addToCart, clampQuantity, clearCart, hydrateShop, removeFromCart, setCartQuantity, ShopItem, toggleFavorite, toShopItem,
} from '@/redux/slice/shopSlice';

const item = (overrides: Partial<ShopItem> = {}): ShopItem => ({
    id: 'p1', slug: 'galaxy-a54', name: 'Galaxy A54', price: 1189, oldPrice: null, promoEndsAt: null, image: 'a.jpg', stock: 3, ...overrides,
});
const empty = () => reducer(undefined, { type: 'init' });

describe('cart', () => {
    it('adds a product once, then increases its quantity', () => {
        let state = reducer(empty(), addToCart(item()));
        state = reducer(state, addToCart(item()));
        expect(state.cart).toHaveLength(1);
        expect(state.cart[0].quantity).toBe(2);
    });

    it('never goes above the stock', () => {
        let state = empty();
        for (let i = 0; i < 5; i += 1) state = reducer(state, addToCart(item({ stock: 3 })));
        expect(state.cart[0].quantity).toBe(3);
        state = reducer(state, setCartQuantity({ id: 'p1', quantity: 99 }));
        expect(state.cart[0].quantity).toBe(3);
    });

    it('never goes above what the API accepts per line, even with a big stock', () => {
        const state = reducer(reducer(empty(), addToCart(item({ stock: 500 }))), setCartQuantity({ id: 'p1', quantity: 50 }));
        expect(state.cart[0].quantity).toBe(MAX_QUANTITY_PER_LINE);
    });

    it('keeps at least one unit; removing is explicit', () => {
        let state = reducer(empty(), addToCart(item()));
        state = reducer(state, setCartQuantity({ id: 'p1', quantity: 0 }));
        expect(state.cart[0].quantity).toBe(1);
        state = reducer(state, setCartQuantity({ id: 'p1', quantity: -4 }));
        expect(state.cart[0].quantity).toBe(1);
        state = reducer(state, removeFromCart('p1'));
        expect(state.cart).toEqual([]);
    });

    it('ignores quantity changes for products not in the cart', () => {
        const state = reducer(empty(), setCartQuantity({ id: 'ghost', quantity: 2 }));
        expect(state.cart).toEqual([]);
    });

    it('is emptied after an order without touching favourites', () => {
        let state = reducer(empty(), addToCart(item()));
        state = reducer(state, toggleFavorite(item({ id: 'p2' })));
        state = reducer(state, clearCart());
        expect(state.cart).toEqual([]);
        expect(state.favorites).toHaveLength(1);
    });

    it('hydrates from storage and marks the store ready', () => {
        const state = reducer(empty(), hydrateShop({ cart: [{ ...item(), quantity: 2 }], favorites: [] }));
        expect(state.hydrated).toBe(true);
        expect(state.cart[0].quantity).toBe(2);
    });
});

describe('favourites', () => {
    it('toggles on and off, newest first', () => {
        let state = reducer(empty(), toggleFavorite(item({ id: 'a' })));
        state = reducer(state, toggleFavorite(item({ id: 'b' })));
        expect(state.favorites.map((f) => f.id)).toEqual(['b', 'a']);
        state = reducer(state, toggleFavorite(item({ id: 'a' })));
        expect(state.favorites.map((f) => f.id)).toEqual(['b']);
    });
});

describe('helpers', () => {
    it('clampQuantity stays between 1 and min(stock, line limit)', () => {
        expect(clampQuantity(5, 2)).toBe(2);
        expect(clampQuantity(5, 0)).toBe(1);
        expect(clampQuantity(0, 10)).toBe(1);
        expect(clampQuantity(25, 100)).toBe(MAX_QUANTITY_PER_LINE);
    });

    it('toShopItem converts API decimals and keeps only the first image', () => {
        const shopItem = toShopItem({
            id: 'p1', slug: 's', name: 'N', price: '1189.000', oldPrice: '1299.000', promoEndsAt: null, images: ['1.jpg', '2.jpg'], stock: 4,
        } as never);
        expect(shopItem).toMatchObject({ price: 1189, oldPrice: 1299, image: '1.jpg', stock: 4 });
        expect(toShopItem({ id: 'p', slug: 's', name: 'N', price: 5, oldPrice: null, images: [], stock: 0 } as never).oldPrice).toBeNull();
    });
});
