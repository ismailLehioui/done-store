import { ShopOrderStatus } from "@/constants/shop";
import { IMeta } from "@/types/common";
import { tagTypes } from "../tag-types";
import { baseApi } from "./baseApi";

export interface ShopOrderItem {
    id: string;
    productId: string | null;
    name: string;
    image: string | null;
    unitPrice: string;
    quantity: number;
}

export interface ShopOrder {
    id: string;
    orderNumber: number;
    email: string | null;
    firstName: string;
    lastName: string;
    phone: string;
    address: string;
    city: string;
    governorate: string;
    postalCode: string | null;
    note: string | null;
    subtotal: string;
    shippingFee: string;
    total: string;
    paymentMethod: string;
    status: ShopOrderStatus;
    items: ShopOrderItem[];
    createdAt: string;
}

export interface CreateShopOrderPayload {
    email?: string;
    firstName: string;
    lastName: string;
    phone: string;
    address: string;
    city: string;
    governorate: string;
    postalCode?: string;
    note?: string;
    acceptTerms: boolean;
    items: { productId: string; quantity: number }[];
}

const URL = "/shop-orders";

const shopOrdersApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        createShopOrder: build.mutation<ShopOrder, CreateShopOrderPayload>({
            query: (data) => ({ url: URL, method: "POST", data }),
            invalidatesTags: [tagTypes.shopOrder, tagTypes.product],
        }),
        getShopOrders: build.query<{ data: ShopOrder[]; meta: IMeta }, Record<string, unknown>>({
            query: (params) => ({ url: URL, method: "GET", params }),
            transformResponse: (response: ShopOrder[], meta: IMeta) => ({ data: response, meta }),
            providesTags: [tagTypes.shopOrder],
        }),
        getMyShopOrders: build.query<ShopOrder[], void>({
            query: () => ({ url: `${URL}/mine`, method: "GET" }),
            providesTags: [tagTypes.shopOrder],
        }),
        updateShopOrderStatus: build.mutation<ShopOrder, { id: string; status: ShopOrderStatus }>({
            query: ({ id, status }) => ({ url: `${URL}/${id}/status`, method: "PATCH", data: { status } }),
            invalidatesTags: [tagTypes.shopOrder, tagTypes.product],
        }),
    }),
});

export const {
    useCreateShopOrderMutation,
    useGetShopOrdersQuery,
    useGetMyShopOrdersQuery,
    useUpdateShopOrderStatusMutation,
} = shopOrdersApi;
