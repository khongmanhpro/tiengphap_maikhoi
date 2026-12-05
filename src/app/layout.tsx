import type { Metadata, Viewport } from "next";
import { Baloo_2, Be_Vietnam_Pro, Patrick_Hand } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BadgeToast } from "@/components/layout/BadgeToast";
import { AudioRouteStopper } from "@/components/layout/AudioRouteStopper";
import { AuthSyncProvider } from "@/lib/supabase/sync";
import { SITE } from "@/lib/site";

const baloo = Baloo_2({ variable: "--font-baloo", subsets: ["latin", "vietnamese"], weight: ["500", "600", "700", "800"] });
const beVietnam = Be_Vietnam_Pro({ variable: "--font-bevietnam", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"] });
const patrick = Patrick_Hand({ variable: "--font-patrick", subsets: ["latin", "vietnamese"], weight: "400" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — Học tiếng Pháp miễn phí từ A1 đến B2`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { type: "website", locale: "vi_VN", siteName: SITE.name, title: SITE.name, description: SITE.description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#fff8ec", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className={`${baloo.variable} ${beVietnam.variable} ${patrick.variable} antialiased`}>
        <AuthSyncProvider>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
          <BadgeToast />
          <AudioRouteStopper />
        </AuthSyncProvider>
      </body>
    </html>
  );
}
