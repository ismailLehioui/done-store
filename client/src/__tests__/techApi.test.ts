import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rows = [
    ['apple-iphone-15-pro', 'iPhone 15 Pro', 'Apple', 2023, 'A17 Pro', 8, [128, 256], 3274, 6.1],
    ['apple-iphone-15-pro-max', 'iPhone 15 Pro Max', 'Apple', 2023, 'A17 Pro', 8, [256], 4422, 6.7],
    ['apple-iphone-15', 'Apple iPhone 15', 'Apple', 2023, 'A16', 6, [128], null, null],
    ['samsung-galaxy-s24-plus', 'Galaxy S24+', 'Samsung', 2024, null, 12, [256], 4900, 6.7],
    ['old-phone', 'Galaxy S2', 'Samsung', null, null, null, [], null, null],
];

const mockFetch = (handler: (url: string) => unknown) => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
        calls.push(url);
        const body = handler(url);
        if (body instanceof Error) throw body;
        if (body === 404) return { ok: false, status: 404, json: async () => ({}) };
        return { ok: true, status: 200, json: async () => body };
    }));
    return calls;
};

/** Fresh module each test: the index and detail caches are module-level. */
const load = async () => {
    vi.resetModules();
    return import('@/utils/techApi');
};

beforeEach(() => {
    vi.stubGlobal('window', globalThis);
});
afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('normalizeText', () => {
    it('removes accents, punctuation and spells out +', async () => {
        const { normalizeText } = await load();
        expect(normalizeText('  Galaxy S24+ (Écran 6,7") ')).toBe('galaxy s24 plus ecran 6 7');
    });
});

describe('searchPhones', () => {
    it('matches word prefixes, merges brand duplicates and ranks recent exact matches first', async () => {
        const calls = mockFetch(() => ({ rows }));
        const { searchPhones } = await load();
        const results = await searchPhones('ip 15 pro');
        expect(results.map((r) => r.slug)).toEqual(['apple-iphone-15-pro', 'apple-iphone-15-pro-max']);
        expect(results[0]).toMatchObject({ ramGb: 8, storageGb: [128, 256], batteryMah: 3274, displayInch: 6.1 });
        await searchPhones('galaxy');
        expect(calls).toHaveLength(1);
    });

    it('finds "iPhone 15" written with or without the brand once', async () => {
        mockFetch(() => ({ rows }));
        const { searchPhones } = await load();
        const results = await searchPhones('apple iphone 15', 10);
        expect(results.filter((r) => r.slug === 'apple-iphone-15')).toHaveLength(1);
    });

    it('understands "+" and returns nothing for an empty query', async () => {
        mockFetch(() => ({ rows }));
        const { searchPhones } = await load();
        expect((await searchPhones('s24+'))[0].slug).toBe('samsung-galaxy-s24-plus');
        expect(await searchPhones('   ')).toEqual([]);
        expect((await searchPhones('galaxy s2', 10)).find((r) => r.slug === 'old-phone')?.storageGb).toEqual([]);
    });

    it('can retry after a network failure', async () => {
        let fail = true;
        mockFetch(() => (fail ? new Error('offline') : { rows }));
        const { searchPhones } = await load();
        await expect(searchPhones('iphone')).rejects.toThrow(/Impossible de joindre TechAPI/);
        fail = false;
        expect((await searchPhones('iphone')).length).toBeGreaterThan(0);
    });

    it('reports HTTP errors and time-outs in French', async () => {
        mockFetch(() => 404);
        let api = await load();
        await expect(api.searchPhones('iphone')).rejects.toThrow(/Impossible de joindre/);
        vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('aborted', 'AbortError'); }));
        api = await load();
        await expect(api.searchPhones('iphone')).rejects.toThrow(/délai dépassé/);
    });
});

describe('matchOne', () => {
    it('matched, ambiguous or unmatched', async () => {
        mockFetch(() => ({ rows }));
        const { matchOne } = await load();
        expect((await matchOne('iPhone 15 Pro Max')).status).toBe('matched');
        expect((await matchOne('nokia 3310')).status).toBe('unmatched');
        expect((await matchOne('galaxy')).status).toMatch(/matched|ambiguous/);
        expect((await matchOne('iphone 15 pro')).results[0].slug).toBe('apple-iphone-15-pro');
    });
});

describe('fetchPhone', () => {
    it('caches each phone and forgets failures', async () => {
        let fail = true;
        const calls = mockFetch(() => (fail ? 404 : { slug: 'x', name: 'X' }));
        const { fetchPhone } = await load();
        await expect(fetchPhone('x y')).rejects.toThrow();
        fail = false;
        await fetchPhone('x y');
        await fetchPhone('x y');
        expect(calls).toHaveLength(2);
        expect(calls[1]).toContain('x%20y/index.json');
    });
});

describe('phoneToDraft', () => {
    it('builds a French description from known specs and keeps only licensed https images', async () => {
        const { phoneToDraft, TECHAPI_ATTRIBUTION } = await load();
        const draft = phoneToDraft({
            slug: 'apple-iphone-15-pro', name: 'Apple iPhone 15 Pro', brand: { name: 'Apple' },
            soc: { name: 'A17 Pro', gpu_name: null }, release_date: '2023-09-22', ram_gb: 8, storage_options_gb: [128, 1000],
            display: { size_inch: 6.1, type: 'OLED', resolution: null },
            cameras: [{ type: 'main', raw: '48 MP' }, { type: 'main', raw: '12 MP' }, { type: 'selfie', raw: '12 MP' }],
            battery_mah: 3274, charging_wired_w: 27, charging_wireless_w: 15, weight_g: 187,
            dimensions: { height: 146.6, width: 70.6, depth: null }, os: 'iOS 17',
            variant: { network: { cellular: '5G' } },
            connectivity: { wifi: '6E', nfc: true, ir: false, bands: [], usb: ['USB-C', '3.0'] },
            image_url: 'https://img.test/1.jpg', images: ['https://img.test/1.jpg', { url: 'http://insecure.test/2.jpg' }, { url: 'https://img.test/3.jpg' }],
            image_license: 'CC BY-SA', image_attribution: 'Wikimedia',
        }, 'k1');
        expect(draft).toMatchObject({ key: 'k1', brand: 'Apple', model: 'iPhone 15 Pro', stock: 0, isPublished: false, condition: 'new' });
        expect(draft.description).toContain('(sortie 2023)');
        expect(draft.description).toContain('• Stockage : 128 Go / 1 To');
        expect(draft.description).toContain('• Appareil photo principal : 48 MP + 12 MP');
        expect(draft.description).toContain('• Charge : 27 W filaire, 15 W sans fil');
        expect(draft.description).toContain('• Connectivité : wifi 6E, nfc, usb USB-C/3.0');
        expect(draft.description).toContain('• Dimensions : 146.6 × 70.6 mm');
        expect(draft.description).not.toContain('GPU');
        expect(draft.description.endsWith(TECHAPI_ATTRIBUTION)).toBe(true);
        expect(draft.images.map((i) => i.url)).toEqual(['https://img.test/1.jpg', 'https://img.test/3.jpg']);
        expect(draft.selectedImages).toHaveLength(2);
    });

    it('works with a bare record: no brand, no specs, unlicensed images not preselected', async () => {
        const { phoneToDraft } = await load();
        const draft = phoneToDraft({ slug: 's', name: 'Mystery', image_url: 'https://img.test/a.jpg' }, 'k');
        expect(draft.model).toBe('Mystery');
        expect(draft.brand).toBe('');
        expect(draft.description.startsWith('Mystery.')).toBe(true);
        expect(draft.selectedImages).toEqual([]);
    });
});

describe('parseCsvNames', () => {
    it('reads a named column, quotes, ; separators, BOM and removes duplicates', async () => {
        const { parseCsvNames, CSV_TEMPLATE } = await load();
        expect(parseCsvNames('\uFEFFprix;Nom\n10;"Galaxy ""S24"""\n12;iPhone 15\n\n12;iPhone 15')).toEqual(['Galaxy "S24"', 'iPhone 15']);
        expect(parseCsvNames('Pixel 8\r\n"Nothing, Phone 2"')).toEqual(['Pixel 8', 'Nothing, Phone 2']);
        expect(parseCsvNames(CSV_TEMPLATE)).toHaveLength(3);
        expect(parseCsvNames('')).toEqual([]);
    });
});
