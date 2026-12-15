import Blog from "@/components/homepageUI/Blog";
import HeroSection from "@/components/homepageUI/HeroSection";
import IntroPage from "@/components/homepageUI/IntroPage";
import NeedContact from "@/components/homepageUI/NeedContact";
import OurService from "@/components/homepageUI/OurService";
import ServiceHeading from "@/components/homepageUI/ServiceHeading";
import Testimonial from "@/components/homepageUI/Testimonial";

const HomePage = () => {
  return (
    <main>
      <HeroSection />
      <ServiceHeading />
      <IntroPage />
      <OurService />
      <NeedContact />
      <Testimonial />
      <Blog />
    </main>
  )
}

export default HomePage