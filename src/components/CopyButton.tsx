"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="no-print inline-flex items-center gap-1 rounded-md border border-ink-600 px-2 py-0.5 text-[11px] text-ink-300 hover:border-gold-600 hover:text-gold-400"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          window.prompt("انسخ النص:", text);
        }
      }}
    >
      {done ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {done ? "نُسخ" : "نسخ"}
    </button>
  );
}
