import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "اصعد CI — تحليل المنافسين",
    short_name: "اصعد CI",
    description: "حلّل إعلانات منافسيك واكتب إعلاناتك بالذكاء الاصطناعي",
    lang: "ar",
    dir: "rtl",
    start_url: "/dashboard?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#070708",
    theme_color: "#070708",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "ستوديو الذكاء الاصطناعي", url: "/studio", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "المنافسون", url: "/competitors", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
