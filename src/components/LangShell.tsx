"use client";

import { useEffect } from "react";

/** صفحات الإنكليزي: يضبط lang/dir على <html> ويرجعها للعربي عند المغادرة. */
export function LangShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const el = document.documentElement;
    el.lang = "en";
    el.dir = "ltr";
    return () => {
      el.lang = "ar";
      el.dir = "rtl";
    };
  }, []);
  return (
    <div lang="en" dir="ltr" className="font-sans">
      {children}
    </div>
  );
}
