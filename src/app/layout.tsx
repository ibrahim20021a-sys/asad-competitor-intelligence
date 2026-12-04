import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ASعد Competitor Intelligence", template: "%s | ASعد CI" },
  description: "منصة تحليل المنافسين الإعلانية — شركة اصعد للإعلانات والتسويق الرقمي",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#070708" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
