import { describe, expect, it } from 'vitest';
import { formatOrderNumber, GOVERNORATES, SHIPPING_FEE, SHOP_ORDER_STATUS } from '@/constants/shop';

describe('shop constants', () => {
    it('lists the 24 Tunisian governorates once each', () => {
        expect(GOVERNORATES).toHaveLength(24);
        expect(new Set(GOVERNORATES).size).toBe(24);
    });

    it('matches the API delivery fee', () => {
        expect(SHIPPING_FEE).toBe(7);
    });

    it('formats order numbers for customers', () => {
        expect(formatOrderNumber(1)).toBe('DT-1001');
        expect(formatOrderNumber(42)).toBe('DT-1042');
    });

    it('has a label for every order status', () => {
        expect(Object.keys(SHOP_ORDER_STATUS).sort()).toEqual(['cancelled', 'confirmed', 'delivered', 'pending', 'shipped']);
    });
});
