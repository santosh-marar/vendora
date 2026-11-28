import { DesktopNavbar } from "@/components/custom/desktop-navbar";
import { Footer } from "@/components/custom/footer";
import { HomeCarousel } from "@/components/custom/home-carousel";
import MobileNavbar from "@/components/custom/mobile-navbar";
import HomeProduct from "@/components/custom/product/home-product";

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col">
      <DesktopNavbar />

      {/* Bottom padding on mobile keeps the last row clear of the tab bar */}
      <main className="flex-1 pb-20 md:pb-0">
        <HomeCarousel />
        <HomeProduct />
      </main>

      <MobileNavbar />
      <Footer />
    </div>
  );
}
