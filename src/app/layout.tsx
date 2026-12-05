import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Spotlight } from "@/components/fx/Spotlight";

export const metadata: Metadata = {
  title: { default: "ASعد Competitor Intelligence", template: "%s | ASعد CI" },
  description: "منصة تحليل المنافسين الإعلانية — شركة اصعد للإعلانات والتسويق الرقمي",
  robots: { index: false, follow: false },
  applicationName: "اصعد CI",
  appleWebApp: { capable: true, title: "اصعد CI", statusBarStyle: "black" },
  icons: { icon: [{ url: "/favicon.ico" }, { url: "/icon-192.png", type: "image/png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#070708", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased">
      <body className="min-h-full">
        {children}
        <Spotlight />
      </body>
    </html>
  );
}
