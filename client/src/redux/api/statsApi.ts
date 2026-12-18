import { baseApi } from "./baseApi";

export type DashboardStats = {
    revenue: { month: number; previousMonth: number; year: number; unpaidAmount: number; unpaidCount: number };
    repairs: { done: number; active: number; thisMonth: number };
    customers: { total: number; newThisMonth: number };
    products: { published: number; outOfStock: number };
    monthly: { key: string; revenue: number; repairs: number }[];
    byStatus: { status: string; count: number }[];
    byDevice: { label: string; count: number }[];
    recentRepairs: { id: string; deviceType: string; status: string; createdAt: string; user?: { name: string } | null }[];
};

const statsApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        getDashboardStats: build.query<DashboardStats, void>({
            query: () => ({ url: "/stats/dashboard", method: "GET" }),
            keepUnusedDataFor: 30,
        }),
    }),
});

export const { useGetDashboardStatsQuery } = statsApi;
