/**
 * TechAPI smartphone dataset (https://github.com/GetTechAPI/TechAPI), data licensed CC BY-SA 4.0.
 * Everything runs in the admin's browser: the compact search index (~1.3 MB gzip) is fetched once
 * and kept in memory, and full records are fetched only for the phones the admin picks.
 * Our backend never downloads the dataset.
 */
import { ImportDraft, ImportImage } from "@/types/productImport";

const BASE_URL = "https://gettechapi.github.io/TechAPI/v1/smartphones";
const TIMEOUT_MS = 20000;
export const TECHAPI_ATTRIBUTION = "Fiche technique : TechAPI (gettechapi.github.io/TechAPI), licence CC BY-SA 4.0.";

/** [slug, name, brand, year, soc, ram_gb, storage_options_gb, battery_mah, display_size] */
type SearchRow = [string, string, string, number | null, string | null, number | null, number[], number | null, number | null];

export interface PhoneMatch {
    slug: string;
    name: string;
    brand: string;
    year: number | null;
    ramGb: number | null;
    storageGb: number[];
    batteryMah: number | null;
    displayInch: number | null;
    score: number;
}

interface IndexedRow { row: SearchRow; text: string; words: string[] }

let indexPromise: Promise<IndexedRow[]> | null = null;
const detailCache = new Map<string, Promise<TechApiPhone>>();

export const normalizeText = (value: string) => value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const fetchJson = async <T,>(url: string): Promise<T> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`TechAPI ${response.status}`);
        return (await response.json()) as T;
    } catch (error) {
        throw new Error(error instanceof DOMException && error.name === "AbortError"
            ? "TechAPI ne répond pas (délai dépassé). Réessayez."
            : "Impossible de joindre TechAPI. Vérifiez la connexion et réessayez.");
    } finally {
        window.clearTimeout(timer);
    }
};

/** Loads the search index once per page session (the browser HTTP cache also keeps it). */
export const loadPhoneIndex = () => {
    if (!indexPromise) {
        indexPromise = fetchJson<{ rows: SearchRow[] }>(`${BASE_URL}/search.json`)
            .then(({ rows }) => rows.map((row) => {
                // "iPhone 15 Pro" and "Apple iPhone 15 Pro" must give the same key
                const name = normalizeText(row[1]);
                const brand = normalizeText(row[2]);
                const text = name.startsWith(`${brand} `) ? name : `${brand} ${name}`;
                return { row, text, words: text.split(" ") };
            }))
            .catch((error) => {
                indexPromise = null; // allow a retry
                throw error;
            });
    }
    return indexPromise;
};

/**
 * Fuzzy search: every query word must start a word of "brand + name" (so "ip 15 pro" finds "iPhone 15 Pro").
 * Variants of the same commercial name are merged; shorter names and recent years rank first.
 */
export const searchPhones = async (query: string, limit = 12): Promise<PhoneMatch[]> => {
    const terms = normalizeText(query).split(" ").filter(Boolean);
    if (!terms.length) return [];
    const index = await loadPhoneIndex();
    const best = new Map<string, PhoneMatch>();

    for (const { row, text, words } of index) {
        if (!terms.every((term) => words.some((word) => word.startsWith(term)))) continue;
        const exactWords = terms.filter((term) => words.includes(term)).length;
        const score = exactWords * 10 - (words.length - terms.length) * 2 + (row[3] ? (row[3] - 2000) / 10 : 0)
            + (row[8] ? 1 : 0) + (row[7] ? 1 : 0);
        const key = text;
        const current = best.get(key);
        if (!current || score > current.score) {
            best.set(key, {
                slug: row[0], name: row[1], brand: row[2], year: row[3], ramGb: row[5],
                storageGb: row[6] || [], batteryMah: row[7], displayInch: row[8], score,
            });
        }
    }
    return Array.from(best.values()).sort((a, b) => b.score - a.score).slice(0, limit);
};

/** Best single match for one free-text line (CSV / multi-input). "ambiguous" when the top two are close. */
export const matchOne = async (query: string) => {
    const results = await searchPhones(query, 5);
    if (!results.length) return { status: "unmatched" as const, results };
    const ambiguous = results.length > 1 && results[0].score - results[1].score < 3 && normalizeText(results[0].name) !== normalizeText(query);
    return { status: ambiguous ? "ambiguous" as const : "matched" as const, results };
};

export interface TechApiPhone {
    slug: string;
    name: string;
    brand?: { name?: string } | null;
    soc?: { name?: string; gpu_name?: string | null } | null;
    release_date?: string | null;
    ram_gb?: number | null;
    storage_options_gb?: number[];
    variant?: { network?: { cellular?: string | null }; model_numbers?: string[] } | null;
    model_numbers?: string[];
    display?: { size_inch?: number | null; resolution?: string | null; type?: string | null } | null;
    cameras?: { type?: string; raw?: string }[];
    battery_mah?: number | null;
    charging_wired_w?: number | null;
    charging_wireless_w?: number | null;
    weight_g?: number | null;
    dimensions?: Record<string, number | string | null> | null;
    os?: string | null;
    connectivity?: Record<string, unknown> | null;
    image_url?: string | null;
    images?: (string | { url?: string })[];
    image_license?: string | null;
    image_attribution?: string | null;
}

export const fetchPhone = (slug: string) => {
    if (!detailCache.has(slug)) {
        const request = fetchJson<TechApiPhone>(`${BASE_URL}/${encodeURIComponent(slug)}/index.json`);
        request.catch(() => detailCache.delete(slug));
        detailCache.set(slug, request);
    }
    return detailCache.get(slug)!;
};

const storageLabel = (gb: number) => (gb >= 1000 ? `${gb / 1000} To` : `${gb} Go`);

const connectivityText = (connectivity?: Record<string, unknown> | null) => {
    if (!connectivity) return "";
    return Object.entries(connectivity)
        .filter(([, value]) => value !== null && value !== false && value !== "" && !(Array.isArray(value) && !value.length))
        .map(([key, value]) => (value === true ? key : `${key} ${Array.isArray(value) ? value.join("/") : String(value)}`))
        .join(", ");
};

/** Builds a French description from known specs only; unknown values are simply left out. */
export const phoneToDraft = (phone: TechApiPhone, key: string): ImportDraft => {
    const brand = phone.brand?.name || "";
    const model = brand && phone.name.toLowerCase().startsWith(brand.toLowerCase())
        ? phone.name.slice(brand.length).trim()
        : phone.name;
    const main = phone.cameras?.filter((camera) => camera.type === "main").map((camera) => camera.raw).filter(Boolean).join(" + ");
    const selfie = phone.cameras?.filter((camera) => camera.type === "selfie").map((camera) => camera.raw).filter(Boolean).join(" + ");
    const dimensions = phone.dimensions && Object.values(phone.dimensions).some(Boolean)
        ? Object.entries(phone.dimensions).filter(([, value]) => value).map(([, value]) => value).join(" × ") + " mm"
        : "";
    const charging = [
        phone.charging_wired_w ? `${phone.charging_wired_w} W filaire` : "",
        phone.charging_wireless_w ? `${phone.charging_wireless_w} W sans fil` : "",
    ].filter(Boolean).join(", ");
    const display = [
        phone.display?.size_inch ? `${phone.display.size_inch}"` : "",
        phone.display?.type || "",
        phone.display?.resolution || "",
    ].filter(Boolean).join(" · ");

    const specs: [string, string | undefined | null][] = [
        ["Écran", display],
        ["Processeur", phone.soc?.name],
        ["GPU", phone.soc?.gpu_name],
        ["Mémoire vive", phone.ram_gb ? `${phone.ram_gb} Go` : ""],
        ["Stockage", phone.storage_options_gb?.length ? phone.storage_options_gb.map(storageLabel).join(" / ") : ""],
        ["Appareil photo principal", main],
        ["Caméra selfie", selfie],
        ["Batterie", phone.battery_mah ? `${phone.battery_mah} mAh` : ""],
        ["Charge", charging],
        ["Système", phone.os],
        ["Réseau", phone.variant?.network?.cellular],
        ["Connectivité", connectivityText(phone.connectivity)],
        ["Dimensions", dimensions],
        ["Poids", phone.weight_g ? `${phone.weight_g} g` : ""],
    ];
    const lines = specs.filter(([, value]) => value).map(([label, value]) => `• ${label} : ${value}`);

    // Only images that come with a stated licence are offered; the admin confirms before they are copied.
    const imageUrls = [phone.image_url, ...(phone.images || []).map((image) => (typeof image === "string" ? image : image?.url))]
        .filter((url): url is string => Boolean(url && url.startsWith("https://")));
    const images: ImportImage[] = Array.from(new Set(imageUrls)).map((url) => ({
        url, license: phone.image_license, attribution: phone.image_attribution,
    }));

    return {
        key,
        sourceSlug: phone.slug,
        name: phone.name,
        brand,
        model,
        description: [`${phone.name}${phone.release_date ? ` (sortie ${phone.release_date.slice(0, 4)})` : ""}.`, "", ...lines, "", TECHAPI_ATTRIBUTION].join("\n"),
        images,
        selectedImages: images.filter((image) => image.license).map((image) => image.url).slice(0, 8),
        stock: 0,
        condition: "new",
        isPublished: false,
        allowSimilar: false,
    };
};

/** Very small CSV reader: first column, or the "name"/"nom"/"model"/"modele" column; quotes supported. */
export const parseCsvNames = (content: string): string[] => {
    const rows = content.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
    const split = (line: string) => {
        const cells: string[] = [];
        let cell = "";
        let quoted = false;
        for (let i = 0; i < line.length; i += 1) {
            const char = line[i];
            if (char === '"' && quoted && line[i + 1] === '"') { cell += '"'; i += 1; }
            else if (char === '"') quoted = !quoted;
            else if ((char === "," || char === ";") && !quoted) { cells.push(cell); cell = ""; }
            else cell += char;
        }
        cells.push(cell);
        return cells.map((value) => value.trim());
    };
    if (!rows.length) return [];
    const header = split(rows[0]).map((cell) => normalizeText(cell));
    const column = header.findIndex((cell) => ["name", "nom", "model", "modele", "produit", "product"].includes(cell));
    const body = column >= 0 ? rows.slice(1) : rows;
    return Array.from(new Set(body.map((line) => split(line)[Math.max(column, 0)]).filter(Boolean)));
};

export const CSV_TEMPLATE = "nom\nApple iPhone 15 Pro\nSamsung Galaxy S24\nXiaomi Redmi Note 13\n";
