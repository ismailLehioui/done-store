import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authKey } from '@/constants/storageKey';

const store = new Map<string, string>();
const fakeStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
};
const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = (payload: object) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.signature`;

beforeEach(() => {
    store.clear();
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('localStorage', fakeStorage);
});
afterEach(() => vi.unstubAllGlobals());

describe('local storage helpers', () => {
    it('read and write, and do nothing on the server or without a key', async () => {
        const { getFromLocalStorage, setLocalStorage } = await import('@/utils/local-storage');
        setLocalStorage('k', 'v');
        expect(getFromLocalStorage('k')).toBe('v');
        expect(getFromLocalStorage('')).toBe('');
        expect(setLocalStorage('', 'v')).toBe('');
        vi.stubGlobal('window', undefined);
        expect(getFromLocalStorage('k')).toBe('');
        expect(setLocalStorage('k', 'w')).toBe('');
    });
});

describe('auth service', () => {
    it('stores the token, decodes the user and logs out', async () => {
        const auth = await import('@/service/auth.service');
        expect(auth.getUserInfo()).toBeNull();
        expect(auth.isLoggedIn()).toBe(false);
        auth.setUserInfo({ accessToken: token({ id: 'u1', role: 'admin', email: 'a@test.local' }) });
        expect(auth.isLoggedIn()).toBe(true);
        expect(auth.getUserInfo()).toMatchObject({ id: 'u1', role: 'admin' });
        auth.loggedOut(authKey);
        expect(auth.isLoggedIn()).toBe(false);
    });

    it('ignores a token without a user id', async () => {
        const auth = await import('@/service/auth.service');
        store.set(authKey, token({ role: 'admin' }));
        expect(auth.getUserInfo()).toBeNull();
        store.set(authKey, token({ id: 42 }));
        expect(auth.getUserInfo()).toBeNull();
    });
});

describe('small helpers', () => {
    it('truncate, form error lookup, hydration flag, API base URL', async () => {
        const { truncate } = await import('@/helpers/truncate');
        expect(truncate('Réparation rapide', 10)).toBe('Réparatio…');
        expect(truncate('court', 10)).toBe('court');

        const { getErrorMessageByPropertyName } = await import('@/utils/schema-validation');
        const errors = { contact: { phone: { message: 'Téléphone requis' } } };
        expect(getErrorMessageByPropertyName(errors, 'contact.phone')).toBe('Téléphone requis');
        expect(getErrorMessageByPropertyName(errors, 'contact.email')).toBeUndefined();

        const hydration = await import('@/lib/hydration');
        expect(hydration.isAppHydrated()).toBe(false);
        hydration.markAppHydrated();
        expect(hydration.isAppHydrated()).toBe(true);

        const { getBaseUrl } = await import('@/helpers/config/envConfig');
        expect(getBaseUrl()).toMatch(/^https?:\/\/.+\/api\/v1$/);
    });
});
