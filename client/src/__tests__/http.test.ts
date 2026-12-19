import { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authKey } from '@/constants/storageKey';
import { axiosBaseQuery } from '@/helpers/axios/axiosBaseQuery';
import { instance } from '@/helpers/axios/axiosInstance';
import { getHeroAnnouncements } from '@/lib/serverApi';

const store = new Map<string, string>();
let lastRequest: InternalAxiosRequestConfig | null = null;

beforeEach(() => {
    store.clear();
    lastRequest = null;
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null });
});
afterEach(() => {
    vi.unstubAllGlobals();
    instance.defaults.adapter = undefined;
});

const respond = (status: number, data: unknown) => {
    instance.defaults.adapter = async (config) => {
        lastRequest = config;
        const response = { data, status, statusText: '', headers: {}, config };
        if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, response);
        return response;
    };
};

describe('API client', () => {
    it('sends the stored token and unwraps { data, meta }', async () => {
        store.set(authKey, 'jwt-token');
        respond(200, { sucess: true, data: [{ id: 'p1' }], meta: { total: 1 } });
        const result = await axiosBaseQuery({ baseUrl: 'http://api.test' })({ url: '/products', method: 'GET', params: { page: 1 } }, {} as never, {});
        expect(result).toEqual({ data: [{ id: 'p1' }], meta: { total: 1 } });
        expect((lastRequest!.headers as AxiosHeaders).get('Authorization')).toBe('jwt-token');
        expect(lastRequest!.url).toBe('http://api.test/products');
        expect(lastRequest!.params).toEqual({ page: 1 });
    });

    it('sends no token when signed out', async () => {
        respond(200, { data: null });
        await axiosBaseQuery()({ url: '/x', method: 'GET' }, {} as never, {});
        expect((lastRequest!.headers as AxiosHeaders).get('Authorization')).toBeUndefined();
    });

    it('turns API errors into { status, data } so pages can show the message', async () => {
        respond(409, { sucess: false, message: 'Stock insuffisant' });
        const result = await axiosBaseQuery()({ url: '/shop-orders', method: 'POST', data: {} }, {} as never, {});
        expect(result).toEqual({ error: { status: 409, data: { sucess: false, message: 'Stock insuffisant' } } });
    });

    it('reports network errors without a status', async () => {
        instance.defaults.adapter = async (config) => { throw new AxiosError('Network Error', 'ERR_NETWORK', config); };
        const result = await axiosBaseQuery()({ url: '/x', method: 'GET' }, {} as never, {});
        expect(result).toEqual({ error: { status: undefined, data: 'Network Error' } });
    });
});

describe('server-side homepage announcements', () => {
    it('returns the list, or null on any failure', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ data: [{ id: 'a1' }] }) })));
        expect(await getHeroAnnouncements()).toEqual([{ id: 'a1' }]);
        vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ data: 'oops' }) })));
        expect(await getHeroAnnouncements()).toBeNull();
        vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
        expect(await getHeroAnnouncements()).toBeNull();
        vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
        expect(await getHeroAnnouncements()).toBeNull();
    });
});
