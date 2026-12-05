"use client";

import { useEffect } from "react";

/** يرسل حدث زيارة مرة واحدة لكل جلسة متصفح. */
export function Track({ event }: { event: "landing_view" | "signup_view" }) {
  useEffect(() => {
    try {
      const k = `tracked:${event}`;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch {}
    fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event }), keepalive: true }).catch(() => {});
  }, [event]);
  return null;
}
