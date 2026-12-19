import Blog from "@/components/homepageUI/Blog";
import BrandStrip from "@/components/homepageUI/BrandStrip";
import FeaturedProducts from "@/components/homepageUI/FeaturedProducts";
import FlashSale from "@/components/homepageUI/FlashSale";
import HeroSection from "@/components/homepageUI/HeroSection";
import NeedContact from "@/components/homepageUI/NeedContact";
import ShopByCategory from "@/components/homepageUI/ShopByCategory";
import TrustStrip from "@/components/homepageUI/TrustStrip";
import Testimonial from "@/components/homepageUI/LazyTestimonial";

const HomePage = () => {
  return (
    <main>
      <HeroSection />
      <ShopByCategory />
      <FeaturedProducts
        id="weekly-offers"
        eyebrow="Top offres"
        title="Offres de la semaine"
        href="/products?onSale=true"
        linkLabel="Toutes les promos"
        query={{ onSale: "true", sortBy: "createdAt", sortOrder: "desc" }}
        limit={8}
        alt
        hideWhenEmpty
        bannerPlacement="weekly-offers"
        bannerSide="right"
      />
      <FlashSale />
      <FeaturedProducts eyebrow="Nouveautés" title="Derniers arrivages" limit={4} bannerPlacement="new-arrivals" bannerSide="left" />
      <BrandStrip />
      <TrustStrip />
      <Testimonial />
      <Blog />
      <NeedContact />
    </main>
  )
}

export default HomePage
