import type { Metadata } from "next";
import { LangShell } from "@/components/LangShell";

export const metadata: Metadata = {
  title: { default: "Asad CI — See what your competitors advertise, and beat them", template: "%s | Asad CI" },
  description: "Analyze your competitors' Facebook & Instagram ads with AI, estimate their activity, and get ready-to-run ad ideas.",
  robots: { index: true, follow: true },
  alternates: { languages: { ar: "/", en: "/en" } },
};

export default function EnLayout({ children }: { children: React.ReactNode }) {
  return <LangShell>{children}</LangShell>;
}
