"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

function useEnv() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      const ua = navigator.userAgent;
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
      const ios = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
      return `${standalone ? 1 : 0}${ios ? 1 : 0}${deferred ? 1 : 0}`;
    },
    () => "100", // على الخادم: لا نعرض شيئاً
  );
}

/** زر «ثبّت التطبيق» — أندرويد/كروم: نافذة التثبيت. آيفون: تعليمات «إضافة للشاشة الرئيسية». */
export function InstallApp({ variant = "button" }: { variant?: "button" | "sidebar" }) {
  const env = useEnv();
  const [standalone, ios, canPrompt] = [env[0] === "1", env[1] === "1", env[2] === "1"];
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (!help) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setHelp(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [help]);

  if (standalone || (!ios && !canPrompt)) return null;

  async function install() {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice.catch(() => null);
      deferred = null;
      listeners.forEach((l) => l());
    } else setHelp(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        className={variant === "sidebar"
          ? "flex w-full items-center gap-2 rounded-lg border border-gold-700/60 px-3 py-2 text-sm text-gold-300 hover:bg-gold-500/10"
          : "btn-ghost"}
      >
        <Download className="h-4 w-4" /> ثبّت التطبيق على موبايلك
      </button>
      {help ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/70 p-4 sm:place-items-center" onClick={() => setHelp(false)}>
          <div className="card w-full max-w-sm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="تثبيت التطبيق">
            <div className="mb-3 flex items-center justify-between">
              <div className="font-bold">ثبّت اصعد CI على الآيفون</div>
              <button aria-label="إغلاق" onClick={() => setHelp(false)} className="p-1 text-ink-400"><X className="h-4 w-4" /></button>
            </div>
            <ol className="space-y-3 text-sm leading-7">
              <li>١. افتح الموقع بمتصفح <b>Safari</b>.</li>
              <li className="flex items-center gap-1">٢. اضغط زر المشاركة <Share className="inline h-4 w-4 text-sky-400" /> أسفل الشاشة.</li>
              <li className="flex items-center gap-1">٣. اختار <b>«إضافة إلى الشاشة الرئيسية»</b> <SquarePlus className="inline h-4 w-4" />.</li>
              <li>٤. اضغط <b>«إضافة»</b>. تطلعلك أيقونة اصعد CI مثل أي تطبيق.</li>
            </ol>
          </div>
        </div>
      ) : null}
    </>
  );
}
