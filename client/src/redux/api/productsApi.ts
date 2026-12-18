import { Product, ProductCategory, ProductListResponse, ProductQuery } from "@/types/products";
import { IMeta } from "@/types";
import { ImportProductPayload, ImportResult, SimilarProduct } from "@/types/productImport";
import { tagTypes } from "../tag-types";
import { baseApi } from "./baseApi";

const PRODUCTS_URL = "/products";

const productsApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        getProducts: build.query<ProductListResponse, ProductQuery>({
            query: (params) => ({ url: PRODUCTS_URL, method: "GET", params }),
            transformResponse: (response: Product[], meta: IMeta) => ({ data: response, meta }),
            providesTags: [tagTypes.product],
        }),
        getProduct: build.query<Product, string>({
            query: (slug) => ({ url: `${PRODUCTS_URL}/${slug}`, method: "GET" }),
            providesTags: [tagTypes.product],
        }),
        /** Upsell: better versions of a product (same brand and category, a little pricier). */
        getProductUpgrades: build.query<Product[], string>({
            query: (slug) => ({ url: `${PRODUCTS_URL}/${slug}/upgrades`, method: "GET" }),
            providesTags: [tagTypes.product],
        }),
        getAdminProducts: build.query<ProductListResponse, ProductQuery>({
            query: (params) => ({ url: `${PRODUCTS_URL}/admin`, method: "GET", params }),
            transformResponse: (response: Product[], meta: IMeta) => ({ data: response, meta }),
            providesTags: [tagTypes.product],
        }),
        getProductCategories: build.query<ProductCategory[], void>({
            query: () => ({ url: `${PRODUCTS_URL}/categories`, method: "GET" }),
            providesTags: [tagTypes.productCategory],
        }),
        getAdminProductCategories: build.query<ProductCategory[], void>({
            query: () => ({ url: `${PRODUCTS_URL}/categories/admin`, method: "GET" }),
            providesTags: [tagTypes.productCategory],
        }),
        /** Existing products similar to the ones about to be imported, keyed by draft key. */
        checkImportDuplicates: build.mutation<Record<string, SimilarProduct[]>, { items: { key: string; name: string; brand?: string | null; model?: string | null }[] }>({
            query: (data) => ({ url: "/products/import/duplicates", method: "POST", data }),
        }),
        /** Dropped / pasted importer images, stored in Cloudinary; returns their URLs. */
        uploadImportImages: build.mutation<string[], FormData>({
            query: (data) => ({ url: "/products/import/images", method: "POST", data, headers: { "Content-Type": "multipart/form-data" } }),
        }),
        /** Saves up to 10 reviewed products; returns one result per product. */
        importProducts: build.mutation<ImportResult[], { products: ImportProductPayload[] }>({
            query: (data) => ({ url: "/products/import", method: "POST", data }),
            invalidatesTags: [tagTypes.product, tagTypes.productCategory],
        }),
        addProduct: build.mutation<Product, FormData>({
            query: (data) => ({
                url: PRODUCTS_URL,
                method: "POST",
                data,
                headers: { "Content-Type": "multipart/form-data" },
            }),
            invalidatesTags: [tagTypes.product],
        }),
        updateProduct: build.mutation<Product, { id: string; data: FormData }>({
            query: ({ id, data }) => ({
                url: `${PRODUCTS_URL}/${id}`,
                method: "PATCH",
                data,
                headers: { "Content-Type": "multipart/form-data" },
            }),
            invalidatesTags: [tagTypes.product],
        }),
        deleteProduct: build.mutation<void, string>({
            query: (id) => ({ url: `${PRODUCTS_URL}/${id}`, method: "DELETE" }),
            invalidatesTags: [tagTypes.product],
        }),
        addProductCategory: build.mutation<ProductCategory, FormData>({
            query: (data) => ({
                url: `${PRODUCTS_URL}/categories`,
                method: "POST",
                data,
                headers: { "Content-Type": "multipart/form-data" },
            }),
            invalidatesTags: [tagTypes.productCategory, tagTypes.product],
        }),
        updateProductCategory: build.mutation<ProductCategory, { id: string; data: FormData }>({
            query: ({ id, data }) => ({
                url: `${PRODUCTS_URL}/categories/${id}`,
                method: "PATCH",
                data,
                headers: { "Content-Type": "multipart/form-data" },
            }),
            invalidatesTags: [tagTypes.productCategory, tagTypes.product],
        }),
        deleteProductCategory: build.mutation<void, string>({
            query: (id) => ({ url: `${PRODUCTS_URL}/categories/${id}`, method: "DELETE" }),
            invalidatesTags: [tagTypes.productCategory, tagTypes.product],
        }),
    }),
    overrideExisting: process.env.NODE_ENV === "development",
});

export const {
    useGetProductUpgradesQuery,
    useGetProductsQuery,
    useGetProductQuery,
    useGetAdminProductsQuery,
    useCheckImportDuplicatesMutation,
    useImportProductsMutation,
    useUploadImportImagesMutation,
    useGetProductCategoriesQuery,
    useGetAdminProductCategoriesQuery,
    useAddProductMutation,
    useUpdateProductMutation,
    useDeleteProductMutation,
    useAddProductCategoryMutation,
    useUpdateProductCategoryMutation,
    useDeleteProductCategoryMutation,
} = productsApi;
