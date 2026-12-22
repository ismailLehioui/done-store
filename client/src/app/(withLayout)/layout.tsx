'use client';

import Contents from "@/components/UI/Content";
import SideBar from "@/components/UI/Sidebar";
import { isLoggedIn } from "@/service/auth.service";
import { isAppHydrated } from "@/lib/hydration";
import { ConfigProvider, Layout, ThemeConfig } from "antd";
import DashboardSkeleton from "@/components/UI/DashboardSkeleton";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { colors, radius } from "@/styles/theme";

/** Same palette as the storefront: black primary actions, warm greys, gold accents. */
const dashboardTheme: ThemeConfig = {
  token: {
    colorPrimary: colors.text,
    colorLink: colors.primaryText,
    colorLinkHover: colors.primaryTextHover,
    borderRadius: radius.md,
    colorBorder: colors.border,
    colorBorderSecondary: colors.borderSubtle,
    colorBgLayout: colors.bg,
  },
  components: {
    Button: { primaryShadow: "none", fontWeight: 600 },
    Table: { headerBg: colors.tableHeaderBg, headerColor: colors.textMuted, rowHoverBg: colors.primarySofter },
    Card: { borderRadiusLG: radius.lg },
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