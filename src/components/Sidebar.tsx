"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import {
  LayoutDashboard,
  Users,
  Megaphone,
  GitCompare,
  History,
  Settings,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  UserCog,
  Briefcase,
  CreditCard,
  Wand2,
  Bot,
  Gift,
  Palette,
  Building2,
} from "lucide-react";
import { Logo } from "@/components/ui";
import type { AppRole } from "@/lib/types";
import { InstallApp } from "@/components/InstallApp";
import { ROLE_LABELS } from "@/lib/types";

const NAV: { href: string; label: string; icon: typeof LayoutDashboard; roles?: AppRole[]; platform?: boolean }[] = [
  { href: "/dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/studio", label: "ستوديو الذكاء الاصطناعي", icon: Wand2 },
  { href: "/assistant", label: "المساعد الذكي", icon: Bot },
  { href: "/clients", label: "العملاء", icon: Briefcase },
  { href: "/competitors", label: "المنافسون", icon: Users },
  { href: "/ads", label: "الإعلانات", icon: Megaphone },
  { href: "/compare", label: "المقارنة", icon: GitCompare },
  { href: "/analyses", label: "سجل التحليلات", icon: History },
  { href: "/subscription", label: "الاشتراك", icon: CreditCard },
  { href: "/admin", label: "الفريق", icon: ShieldCheck, roles: ["admin"] },
  { href: "/referrals", label: "ادعُ واربح", icon: Gift, roles: ["admin"] },
  { href: "/branding", label: "هوية الوكالة", icon: Palette, roles: ["admin"] },
  { href: "/account", label: "حسابي", icon: UserCog },
  { href: "/platform", label: "إدارة المنصة", icon: Building2, platform: true },
  { href: "/settings", label: "إعدادات API", icon: Settings, platform: true },
];

export function Sidebar({
  name,
  role,
  orgName,
  isPlatformAdmin,
}: {
  name: string;
  role: AppRole;
  orgName?: string;
  isPlatformAdmin?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => (n.platform ? isPlatformAdmin : !n.roles || n.roles.includes(role)));

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={clsx(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all duration-200",
              active
                ? "bg-gold-500/10 font-semibold text-gold-400 shadow-[0_0_24px_-10px_rgba(212,175,55,.7)] ring-1 ring-gold-700 before:absolute before:inset-y-2 before:right-0 before:w-1 before:rounded-full before:bg-gold-500 before:shadow-[0_0_10px_rgba(212,175,55,.9)]"
                : "text-ink-300 hover:-translate-x-0.5 hover:bg-ink-800 hover:text-ink-100",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-4 border-t border-ink-700 pt-4">
      <div className="mb-3"><InstallApp variant="sidebar" /></div>
      <a href="/magic" target="_blank" rel="noopener" className="mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-300 transition hover:bg-ink-800 hover:text-gold-400">
        <span className="text-base">🎩</span> استراحة: ألعاب السحر
      </a>
      <div className="mb-3 text-sm">
        {orgName ? <div className="mb-1 truncate text-xs text-ink-400">{orgName}</div> : null}
        <div className="font-medium text-ink-100">{name}</div>
        <div className="text-xs text-gold-500">{ROLE_LABELS[role]}</div>
      </div>
      <form action="/auth/signout" method="post">
        <button className="btn-ghost w-full" type="submit">
          <LogOut className="h-4 w-4" /> تسجيل الخروج
        </button>
      </form>
    </div>
  );

  return (
    <>
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-ink-700 bg-ink-950/95 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button aria-label="القائمة" className="btn-ghost px-2" onClick={() => setOpen((v) => !v)}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {open ? (
        <div className="no-print fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="animate-fade absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <aside
            className="absolute inset-y-0 right-0 flex w-72 flex-col overflow-y-auto border-l border-ink-700 bg-ink-900 p-4 [animation:drawer-in_.3s_cubic-bezier(.22,1,.36,1)_both]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6">
              <Logo />
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      ) : null}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-l border-ink-700 bg-ink-900/85 p-4 backdrop-blur-xl lg:flex">
        <div className="mb-8">
          <Logo />
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
