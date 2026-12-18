import { ServiceStatus } from '@prisma/client';
import prisma from '../../../shared/prisma';

/** Repairs that are finished from the shop's point of view. */
const DONE_STATUSES: ServiceStatus[] = [ServiceStatus.completed, ServiceStatus.fixed, ServiceStatus.dispatched];
const MONTHS = 6;

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

/** Real figures for the admin dashboard, computed from the database (paid invoices = revenue). */
const getDashboard = async () => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const startOfRange = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1), 1);
    const paidSum = (from: Date, to?: Date) => prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { isPaid: true, createdAt: { gte: from, ...(to ? { lt: to } : {}) } },
    });

    const [
        monthRevenue, prevMonthRevenue, yearRevenue, unpaid,
        repairsDone, repairsActive, repairsThisMonth,
        customers, newCustomers, publishedProducts, outOfStock,
        rangeOrders, rangeServices, statusGroups, deviceGroups, recentRepairs,
    ] = await Promise.all([
        paidSum(startOfMonth),
        paidSum(startOfPrevMonth, startOfMonth),
        paidSum(startOfYear),
        prisma.order.aggregate({ _sum: { totalAmount: true }, _count: true, where: { isPaid: false } }),
        prisma.service.count({ where: { status: { in: DONE_STATUSES } } }),
        prisma.service.count({ where: { status: { notIn: DONE_STATUSES } } }),
        prisma.service.count({ where: { createdAt: { gte: startOfMonth } } }),
        prisma.user.count({ where: { role: 'customer' } }),
        prisma.user.count({ where: { role: 'customer', createdAt: { gte: startOfMonth } } }),
        prisma.product.count({ where: { isPublished: true } }),
        prisma.product.count({ where: { isPublished: true, stock: { lte: 0 } } }),
        prisma.order.findMany({ where: { isPaid: true, createdAt: { gte: startOfRange } }, select: { totalAmount: true, createdAt: true } }),
        prisma.service.findMany({ where: { createdAt: { gte: startOfRange } }, select: { createdAt: true } }),
        prisma.service.groupBy({ by: ['status'], _count: { _all: true } }),
        prisma.service.groupBy({ by: ['deviceType'], _count: { _all: true } }),
        prisma.service.findMany({
            take: 5,
            orderBy: { createdAt: 'desc' },
            select: { id: true, deviceType: true, status: true, createdAt: true, user: { select: { name: true } } },
        }),
    ]);

    // last 6 months, oldest first, empty months included
    const months = Array.from({ length: MONTHS }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1) + index, 1);
        return { key: monthKey(date), revenue: 0, repairs: 0 };
    });
    const byKey = new Map(months.map((month) => [month.key, month]));
    rangeOrders.forEach((order) => { const m = byKey.get(monthKey(order.createdAt)); if (m) m.revenue += order.totalAmount || 0; });
    rangeServices.forEach((service) => { const m = byKey.get(monthKey(service.createdAt)); if (m) m.repairs += 1; });

    // top 4 device types (case-insensitive), the rest grouped
    const devices = new Map<string, number>();
    deviceGroups.forEach((group) => {
        const name = (group.deviceType || 'Autre').trim();
        const key = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
        devices.set(key, (devices.get(key) || 0) + group._count._all);
    });
    const sortedDevices = [...devices.entries()].sort((a, b) => b[1] - a[1]);
    const deviceSplit = sortedDevices.slice(0, 4).map(([label, count]) => ({ label, count }));
    const others = sortedDevices.slice(4).reduce((sum, [, count]) => sum + count, 0);
    if (others) deviceSplit.push({ label: 'Autres', count: others });

    return {
        revenue: {
            month: monthRevenue._sum.totalAmount || 0,
            previousMonth: prevMonthRevenue._sum.totalAmount || 0,
            year: yearRevenue._sum.totalAmount || 0,
            unpaidAmount: unpaid._sum.totalAmount || 0,
            unpaidCount: unpaid._count,
        },
        repairs: { done: repairsDone, active: repairsActive, thisMonth: repairsThisMonth },
        customers: { total: customers, newThisMonth: newCustomers },
        products: { published: publishedProducts, outOfStock },
        monthly: months,
        byStatus: statusGroups.map((group) => ({ status: group.status, count: group._count._all })),
        byDevice: deviceSplit,
        recentRepairs,
    };
};

export const StatsService = { getDashboard };
