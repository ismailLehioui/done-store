import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatPrice, getActivePromo } from '@/utils/productPricing';

afterEach(() => vi.useRealTimers());

describe('getActivePromo', () => {
    it('computes the discount when the old price is higher', () => {
        expect(getActivePromo({ price: 750, oldPrice: 1000, promoEndsAt: null })).toEqual({ oldPrice: 1000, percent: 25, endsAt: null });
    });

    it('accepts prices sent as strings (Prisma decimals)', () => {
        expect(getActivePromo({ price: '899.000', oldPrice: '999.000', promoEndsAt: null } as never)?.percent).toBe(10);
    });

    it('ignores a missing, equal or lower old price', () => {
        expect(getActivePromo({ price: 100, oldPrice: null, promoEndsAt: null })).toBeNull();
        expect(getActivePromo({ price: 100, oldPrice: 100, promoEndsAt: null })).toBeNull();
        expect(getActivePromo({ price: 100, oldPrice: 80, promoEndsAt: null })).toBeNull();
    });

    it('stops the promotion at its end date', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-19T10:00:00Z'));
        const running = getActivePromo({ price: 90, oldPrice: 100, promoEndsAt: '2026-12-20T00:00:00Z' } as never);
        expect(running?.endsAt?.toISOString()).toBe('2026-12-20T00:00:00.000Z');
        expect(getActivePromo({ price: 90, oldPrice: 100, promoEndsAt: '2026-12-19T09:59:59Z' } as never)).toBeNull();
        expect(getActivePromo({ price: 90, oldPrice: 100, promoEndsAt: '2026-12-19T10:00:00Z' } as never)).toBeNull();
    });
});

describe('formatPrice', () => {
    it('shows Tunisian dinars with 3 decimals', () => {
        const text = formatPrice(1189).replace(/\s/g, ' ');
        expect(text).toMatch(/1 ?189,000/);
        expect(text).toMatch(/DT|TND/);
    });

    it('accepts decimal strings from the API', () => {
        expect(formatPrice('19.5').replace(/\s/g, ' ')).toMatch(/19,500/);
    });
});
