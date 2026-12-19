'use client';

import Contents from "@/components/UI/Content";
import SideBar from "@/components/UI/Sidebar";
import { isLoggedIn } from "@/service/auth.service";
import { isAppHydrated } from "@/lib/hydration";
import { ConfigProvider, Layout, ThemeConfig } from "antd";
import DashboardSkeleton from "@/components/UI/DashboardSkeleton";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

/** Same palette as the storefront: black primary actions, warm greys, gold accents. */
const dashboardTheme: ThemeConfig = {
  token: {
    colorPrimary: "#171717",
    colorLink: "#947000",
    colorLinkHover: "#d4a200",
    borderRadius: 10,
    colorBorder: "#e4e0d7",
    colorBorderSecondary: "#efede6",
    colorBgLayout: "#f8f7f4",
  },
  components: {
    Button: { primaryShadow: "none", fontWeight: 600 },
    Table: { headerBg: "#faf9f6", headerColor: "#6b685f", rowHoverBg: "#fffbeb" },
    Card: { borderRadiusLG: 14 },
    Tag: { borderRadiusSM: 999 },
  },
};

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const isUserLoggedIn = isLoggedIn();
  const router = useRouter();
  // Ready at once on client-side navigation; on a full page load, wait for the effect below.
  const [isLoading, setIsLoading] = useState<boolean>(() => isAppHydrated() && isUserLoggedIn);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isUserLoggedIn) {
      router.replace('/login');
      return;
    }
    setIsLoading(true)
  }, [router, isUserLoggedIn]);

  if (!isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <ConfigProvider theme={dashboardTheme}>
    <Layout hasSider style={{ minHeight: '100vh' }}>
      <SideBar
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />
      <Contents onOpenSidebar={() => setMobileSidebarOpen(true)}>
        {children}
      </Contents>
    </Layout>
    </ConfigProvider>
  )
}

export default DashboardLayout;