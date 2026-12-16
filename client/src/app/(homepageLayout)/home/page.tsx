import Blog from "@/components/homepageUI/Blog";
import FeaturedProducts from "@/components/homepageUI/FeaturedProducts";
import HeroSection from "@/components/homepageUI/HeroSection";
import IntroPage from "@/components/homepageUI/IntroPage";
import NeedContact from "@/components/homepageUI/NeedContact";
import OurService from "@/components/homepageUI/OurService";
import ShopByCategory from "@/components/homepageUI/ShopByCategory";
import Testimonial from "@/components/homepageUI/Testimonial";

const HomePage = () => {
  return (
    <main>
      <HeroSection />
      <FeaturedProducts />
      <ShopByCategory />
      <Testimonial />
      <IntroPage />
      <OurService />
      <NeedContact />
      <Blog />
    </main>
  )
}

export default HomePage