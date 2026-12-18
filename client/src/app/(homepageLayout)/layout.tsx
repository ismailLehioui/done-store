import Footer from "@/components/UI/Footer";
import HomepageHeader from "@/components/UI/HomepageHeader";
import React from "react";
import PublicFont from "@/components/UI/PublicFont";

const HomePageLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <PublicFont>
            <HomepageHeader />
            {children}
            <Footer />
        </PublicFont>
    )
}

export default HomePageLayout;