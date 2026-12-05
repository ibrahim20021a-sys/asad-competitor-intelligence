"use client";

import { useEffect, useRef, useState } from "react";

/** يعدّ الرقم من صفر لقيمته عند الظهور. يقبل نصاً منسّقاً مثل "1,250" أو "١٢". */
export function CountUp({ value, duration = 900 }: { value: string; duration?: number }) {
  const ar = /[٠-٩]/.test(value);
  const target = Number(value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d.]/g, ""));
  const [n, setN] = useState<number | null>(null);
  const done = useRef(false);
  useEffect(() => {
    if (!Number.isFinite(target) || target === 0 || done.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    done.current = true;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  if (n === null || !Number.isFinite(target)) return <>{value}</>;
  const s = n.toLocaleString(ar ? "ar-IQ" : "en-US");
  return <>{s}</>;
}
