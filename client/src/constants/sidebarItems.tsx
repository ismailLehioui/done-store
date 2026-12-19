import type { MenuProps } from "antd";
import Link from "next/link";
import { USER_ROLE } from "./role";
import {
    CloudDownloadOutlined,
    AppstoreOutlined,
    CalendarOutlined,
    DashboardOutlined,
    FileTextOutlined,
    NotificationOutlined,
    ProfileOutlined,
    ReadOutlined,
    ShoppingOutlined,
    StarOutlined,
    TeamOutlined,
    ToolOutlined,
} from "@ant-design/icons";

export const sidebarItems = (role?: string) => {
    const AdminSidebarItems: MenuProps['items'] = [
        {
            icon: <DashboardOutlined />,
            label: <Link href="/admin/dashboard">Tableau de bord</Link>,
            key: "/admin/dashboard"
        },
        {
            icon: <TeamOutlined />,
            label: <Link href="/admin/team">Équipe</Link>,
            key: "/admin/team"
        },
        {
            icon: <CalendarOutlined />,
            label: <Link href="/admin/appointments">Rendez-vous</Link>,
            key: "/admin/appointments"
        },
        {
            icon: <TeamOutlined />,
            label: <Link href="/admin/customers">Clients</Link>,
            key: "/admin/customers"
        },
        {
            icon: <ShoppingOutlined />,
            label: <Link href="/admin/shop-orders">Commandes boutique</Link>,
            key: "/admin/shop-orders",
        },
        {
            icon: <ProfileOutlined />,
            label: <Link href="/admin/order">Factures réparation</Link>,
            key: "/admin/order",
        },
        {
            icon: <ToolOutlined />,
            label: <Link href="/admin/service-request">Réparations</Link>,
            key: "/admin/service-request",
        },
        {
            icon: <ReadOutlined />,
            label: <Link href="/admin/blog">Blog</Link>,
            key: "/admin/blog"
        },
        {
            icon: <AppstoreOutlined />,
            label: <Link href="/admin/products">Produits</Link>,
            key: "/admin/products"
        },
        {
            icon: <CloudDownloadOutlined />,
            label: <Link href="/admin/product-importer">Import de produits</Link>,
            key: "/admin/product-importer"
        },
        {
            icon: <NotificationOutlined />,
            label: <Link href="/admin/announcements">Annonces</Link>,
            key: "/admin/announcements"
        },
        {
            icon: <StarOutlined />,
            label: <Link href="/admin/testimonials">Avis clients</Link>,
            key: "/admin/testimonials"
        },
    ]

    const customerItems: MenuProps['items'] = [
        {
            icon: <ToolOutlined />,
            label: <Link href={`/${role}/service-request`}>Mes réparations</Link>,
            key: `/${role}/service-request`,
        },
        {
            icon: <ShoppingOutlined />,
            label: <Link href={`/${role}/order`}>Mes commandes</Link>,
            key: `/${role}/order`,
        },
        {
            icon: <CalendarOutlined />,
            label: <Link href={`/${role}/appointments`}>Mes rendez-vous</Link>,
            key: `/${role}/appointments`,
        },
        {
            icon: <FileTextOutlined />,
            label: <Link href={`/${role}/testimonials`}>Mes avis</Link>,
            key: `/${role}/testimonials`
        },
    ];
    if (role === USER_ROLE.ADMIN || role === USER_ROLE.SUPER_ADMIN) return AdminSidebarItems;
    if (role === USER_ROLE.CUSTOMER) return customerItems;
    return [];
}