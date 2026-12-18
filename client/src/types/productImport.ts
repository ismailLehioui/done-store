import { ProductCondition } from "./products";

export interface SimilarProduct {
    id: string;
    name: string;
    slug: string;
    brand: string | null;
    model: string | null;
}

export interface ImportImage {
    url: string;
    license?: string | null;
    attribution?: string | null;
}

/** One product being reviewed in the importer (client-side only until imported). */
export interface ImportDraft {
    key: string;
    sourceSlug: string;
    name: string;
    brand: string;
    model: string;
    description: string;
    images: ImportImage[];
    selectedImages: string[];
    price?: number;
    /** Struck-through price; empty when there is no promotion. */
    oldPrice?: number;
    /** ISO date; optional flash-sale end (shows a countdown). */
    promoEndsAt?: string;
    stock: number;
    categoryId?: string;
    condition: ProductCondition;
    isPublished: boolean;
    allowSimilar: boolean;
    similar?: SimilarProduct[];
    status?: "created" | "duplicate" | "failed";
    message?: string;
    createdSlug?: string;
}

export interface ImportProductPayload {
    key: string;
    name: string;
    brand?: string;
    model?: string;
    description: string;
    price: number;
    oldPrice?: number | null;
    promoEndsAt?: string | null;
    stock: number;
    condition: ProductCondition;
    categoryId: string;
    isPublished: boolean;
    imageUrls: string[];
    allowSimilar: boolean;
}

export interface ImportResult {
    key: string;
    status: "created" | "duplicate" | "failed";
    id?: string;
    slug?: string;
    message?: string;
    similar?: SimilarProduct[];
}
