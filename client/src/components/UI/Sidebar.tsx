"use client";

import { useMemo, useState } from "react";
import { Layout, Menu } from "antd";
import { sidebarItems } from "@/constants/sidebarItems";
import Image from "next/image";
import avatar from "@/assets/avatar.jpg";
import { getUserInfo } from "@/service/auth.service";
import { useCustomerQuery } from "@/redux/api/customersApi";
import Link from "next/link";
import { USER_ROLE } from "@/constants/role";
import { UserOutlined } from "@ant-design/icons";
import { usePathname } from "next/navigation";
import styles from "./Sidebar.module.css";

const { Sider } = Layout;

const SideBar = () => {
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
    const profileHref = data?.role ? `/${data.role}/view-profile` : "/";
    const displayName = data?.name || "Mon compte";

    return (
        <Sider
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            width={280}
            collapsedWidth={76}
            className={styles.sider}
        >
            <div className={styles.brand}>
                <span className={styles.brandMark}>D</span>
                {!collapsed && (
                    <span className={styles.brandText}>
                        DONE TECH
                        <small>{isAdmin ? "ESPACE ADMINISTRATION" : "ESPACE CLIENT"}</small>
                    </span>
                )}
            </div>

            <div className={`${styles.profile} ${collapsed ? styles.profileCollapsed : ""}`}>
                <div className={styles.avatarFrame}>
                    <Image
                        src={data?.profileImg || avatar}
                        width={76}
                        height={76}
                        alt=""
                        className={styles.avatar}
                    />
                </div>
                {!collapsed && (
                    <div className={styles.profileDetails}>
                        <h2 className={styles.name}>{displayName}</h2>
                        <p className={styles.email} title={data?.email || undefined}>
                            {data?.email || "Bienvenue chez DONE TECH"}
                        </p>
                        <span className={styles.roleBadge}>
                            {isAdmin ? "Administrateur" : "Client"}
                        </span>
                        <div className={styles.profileActions}>
                            <Link href={profileHref} className={styles.profileLink}>
                                <UserOutlined />
                                <span>Profil</span>
                            </Link>
                            <Link href="/" className={styles.homeLink}>
                                Accueil
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            <div className={styles.menuSection}>
                {!collapsed && <p className={styles.sectionLabel}>MENU PRINCIPAL</p>}
                <Menu
                    theme="dark"
                    mode="inline"
                    selectedKeys={selectedKey ? [selectedKey] : []}
                    items={items}
                    className={styles.menu}
                />
            </div>
        </Sider>
    );
};

export default SideBar;
