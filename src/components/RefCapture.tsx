"use client";

import { useSyncExternalStore } from "react";
import { Gift } from "lucide-react";

const COOKIE = "asad_ref";

function readRef(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("ref");
    const code = fromUrl?.trim().toUpperCase();
    if (code && /^[A-Z0-9]{5,12}$/.test(code)) {
      document.cookie = `${COOKIE}=${code}; path=/; max-age=${30 * 86400}; samesite=lax; secure`;
      return code;
    }
    const m = document.cookie.match(/(?:^|;\s*)asad_ref=([^;]+)/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** يحفظ كود الدعوة من الرابط (?ref=) بكوكي 30 يوماً، ويعرض تنبيه الهدية بصفحة التسجيل. */
export function RefCapture({ banner, lang = "ar", bonusDays = 7 }: { banner?: boolean; lang?: "ar" | "en"; bonusDays?: number }) {
  const ref = useSyncExternalStore(() => () => {}, readRef, () => null);
  if (!banner || !ref) return null;
  return (
    <div className="mb-4 flex items-center gap-2 rounded-lg border border-gold-700/60 bg-gold-500/10 p-3 text-sm text-gold-200">
      <Gift className="h-4 w-4 shrink-0 text-gold-400" />
      {lang === "en"
        ? `You were invited by a friend — you get ${bonusDays} extra trial days.`
        : `عندك دعوة من صديق 🎁 تاخذ ${bonusDays} أيام إضافية على تجربتك المجانية.`}
    </div>
  );
}
