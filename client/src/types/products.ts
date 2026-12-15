export type ProductCondition = "new" | "used";

export interface ProductCategory {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    isActive: boolean;
}

export interface Product {
    id: string;
    name: string;
    slug: string;
    description: string;
    brand?: string | null;
    model?: string | null;
    price: number | string;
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
