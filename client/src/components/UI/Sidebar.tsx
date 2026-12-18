"use client";

import { useMemo, useState } from "react";
import { Drawer, Layout, Menu } from "antd";
import { sidebarItems } from "@/constants/sidebarItems";
import Image from "next/image";
import avatar from "@/assets/avatar.jpg";
import logo from "@/assets/logo-dark.png";
import { getUserInfo } from "@/service/auth.service";
import { useCustomerQuery } from "@/redux/api/customersApi";
import Link from "next/link";
import { USER_ROLE } from "@/constants/role";
import { UserOutlined } from "@ant-design/icons";
import { usePathname } from "next/navigation";
import styles from "./Sidebar.module.css";

const { Sider } = Layout;

type SideBarProps = {
    mobileOpen: boolean;
    onMobileClose: () => void;
};

const SideBar = ({ mobileOpen, onMobileClose }: SideBarProps) => {
    const [collapsed, setCollapsed] = useState(false);
    const userInfo = getUserInfo();
    const id = userInfo?.id;
    const { data } = useCustomerQuery(id, { skip: !id });
    const pathname = usePathname();
    const items = useMemo(() => sidebarItems(data?.role), [data?.role]);
    const selectedKey = useMemo(() => {
        const keys = (items ?? [])
            .map((item) => item && "key" in item ? item.key : undefined)
            .filter((key): key is string => typeof key === "string")
            .sort((left, right) => right.length - left.length);

        return keys.find((key) => pathname === key || pathname.startsWith(`${key}/`));
    }, [items, pathname]);

    const isAdmin = data?.role === USER_ROLE.ADMIN || data?.role === USER_ROLE.SUPER_ADMIN;
    const profileHref = isAdmin
        ? "/admin/view-profile"
        : data?.role === USER_ROLE.CUSTOMER
            ? "/customer/view-profile"
            : "/";
    const displayName = data?.name || "Mon compte";

    const renderSidebarContent = (isCollapsed: boolean) => (
        <>
            <Link href="/" className={styles.brand} onClick={onMobileClose} aria-label="DONE TECH, accueil">
                {isCollapsed ? (
                    <span className={styles.brandMark}>D</span>
                ) : (
                    <>
                        <Image src={logo} alt="DONE TECH" width={104} height={53} className={styles.logo} />
                        <small className={styles.brandText}>{isAdmin ? "Administration" : "Espace client"}</small>
                    </>
                )}
            </Link>

            <div className={`${styles.profile} ${isCollapsed ? styles.profileCollapsed : ""}`}>
                <div className={styles.avatarFrame}>
                    <Image
                        src={data?.profileImg || avatar}
                        width={76}
                        height={76}
                        alt=""
                        className={styles.avatar}
                    />
                </div>
                {!isCollapsed && (
                    <div className={styles.profileDetails}>
                        <h2 className={styles.name}>{displayName}</h2>
                        <p className={styles.email} title={data?.email || undefined}>
                            {data?.email || "Bienvenue chez DONE TECH"}
                        </p>
                        <span className={styles.roleBadge}>
                            {isAdmin ? "Administrateur" : "Client"}
                        </span>
                        <div className={styles.profileActions}>
                            <Link href={profileHref} className={styles.profileLink} onClick={onMobileClose}>
                                <UserOutlined />
                                <span>Profil</span>
                            </Link>
                            <Link href="/" className={styles.homeLink} onClick={onMobileClose}>
                                Accueil
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            <div className={styles.menuSection}>
                {!isCollapsed && <p className={styles.sectionLabel}>MENU PRINCIPAL</p>}
                <Menu
                    theme="light"
                    mode="inline"
                    selectedKeys={selectedKey ? [selectedKey] : []}
                    items={items}
                    className={styles.menu}
                    onClick={onMobileClose}
                />
            </div>
        </>
    );

    return (
        <>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={setCollapsed}
                width={280}
                collapsedWidth={76}
                className={styles.sider}
            >
                {renderSidebarContent(collapsed)}
            </Sider>
            <Drawer
                title={null}
                closeIcon={null}
                placement="left"
                width={280}
                open={mobileOpen}
                onClose={onMobileClose}
                rootClassName={styles.mobileDrawer}
            >
                {renderSidebarContent(false)}
            </Drawer>
        </>
    );
};

export default SideBar;
