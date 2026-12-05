"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

export interface BellItem {
  id: number;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  created_at: string;
}

const ICON: Record<string, string> = {
  trial: "⏳", billing: "💳", referral: "🎁", share_view: "👀", weekly: "📊", plan: "✅", info: "🔔",
};

function ago(iso: string): string {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `قبل ${Math.max(1, m)} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

export function NotificationBell({ items, unread: initialUnread, readAt }: { items: BellItem[]; unread: number; readAt: string | null }) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      setUnread(0);
      fetch("/api/notifications/read", { method: "POST" }).catch(() => {});
    }
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={toggle} aria-label={`الإشعارات${unread ? ` (${unread} جديدة)` : ""}`} className="relative rounded-lg border border-ink-700 p-2 text-ink-300 hover:border-gold-600 hover:text-gold-400">
        <Bell className="h-4 w-4" />
        {unread > 0 ? (
          <span className="animate-pulse-ring absolute -left-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
        ) : null}
      </button>
      {open ? (
        <div className="animate-enter absolute left-0 top-11 z-50 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 shadow-2xl">
          <div className="border-b border-ink-800 px-4 py-3 text-sm font-bold">الإشعارات</div>
          {items.length ? (
            <ul className="max-h-96 divide-y divide-ink-800 overflow-y-auto">
              {items.map((n) => {
                const isNew = !readAt || n.created_at > readAt;
                const inner = (
                  <div className={`flex gap-3 px-4 py-3 ${isNew ? "bg-gold-500/5" : ""}`}>
                    <span className="text-lg leading-none">{ICON[n.kind] ?? "🔔"}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{n.title}</div>
                      {n.body ? <div className="mt-0.5 text-xs leading-5 text-ink-400">{n.body}</div> : null}
                      <div className="mt-1 text-[10px] text-ink-500">{ago(n.created_at)}</div>
                    </div>
                  </div>
                );
                return <li key={n.id}>{n.href ? <Link href={n.href} onClick={() => setOpen(false)} className="block hover:bg-ink-850">{inner}</Link> : inner}</li>;
              })}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-ink-500">ماكو إشعارات بعد.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
