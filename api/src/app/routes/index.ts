import { ShopOrderRoutes } from '../modules/shopOrders/shopOrders.route';
import { ShopRoutes } from "../modules/shop/shop.route";
import express from 'express';
import { StatsRoutes } from '../modules/stats/stats.route';
import { UserRoutes } from '../modules/users/users.route';
import { AuthRoutes } from '../modules/auth/auth.route';
import { ReviewRoutes } from '../modules/reviews/reviews.route';
import { BlogRoutes } from '../modules/blog/blog.route';
import { ServicesRoutes } from '../modules/service/service.route';
import { OrderRoutes } from '../modules/orders/order.route';
import { ProductsRoutes } from '../modules/products/products.route';
import { AnnouncementRoutes } from '../modules/announcements/announcements.route';

const router = express.Router();

const modulesRoutes = [
    { path: '/users', route: UserRoutes },
    { path: '/auth', route: AuthRoutes },
    { path: '/reviews', route: ReviewRoutes },
    { path: '/blog', route: BlogRoutes },
    { path: '/services', route: ServicesRoutes },
    { path: '/order', route: OrderRoutes },
    { path: '/products', route: ProductsRoutes },
    { path: '/announcements', route: AnnouncementRoutes },
    { path: '/shop', route: ShopRoutes },
    { path: '/shop-orders', route: ShopOrderRoutes },
    { path: '/stats', route: StatsRoutes },
]

modulesRoutes.map((route) => router.use(route.path, route.route))

export default router;