import { Footer } from "@/components/custom/footer";
import MobileNavbar from "@/components/custom/mobile-navbar";

export default function UserLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Bottom padding on mobile keeps content clear of the tab bar */}
      <main className="grow pb-20 md:pb-0">{children}</main>
      <MobileNavbar />
      <Footer />
    </div>
  );
}
