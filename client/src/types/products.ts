export type ProductCondition = "new" | "used";

export interface ProductCategory {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    image?: string | null;
    isActive: boolean;
    _count?: { products: number };
}

export interface Product {
    id: string;
    name: string;
    slug: string;
    description: string;
    brand?: string | null;
    model?: string | null;
    price: number | string;
    oldPrice?: number | string | null;
    promoEndsAt?: string | null;
    condition: ProductCondition;
    stock: number;
    images: string[];
    isPublished: boolean;
    categoryId: string;
    category: ProductCategory;
    createdAt: string;
    updatedAt: string;
}

export interface ProductQuery {
    searchTerm?: string;
    category?: string;
    condition?: ProductCondition;
    minPrice?: number;
    maxPrice?: number;
    available?: "true" | "false";
    onSale?: "true";
    isPublished?: "true" | "false";
    page?: number;
    limit?: number;
    sortBy?: "createdAt" | "price" | "name";
    sortOrder?: "asc" | "desc";
}

export interface ProductListResponse {
    data: Product[];
    meta: {
        page: number;
        limit: number;
        total: number;
    };
}
