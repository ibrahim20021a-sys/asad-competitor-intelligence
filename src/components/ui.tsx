import { CountUp } from "@/components/fx/CountUp";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, Info, XCircle, CheckCircle2 } from "lucide-react";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-ink-100">{title}</h1>
        <div className="mt-2 h-0.5 w-12 rounded-full bg-linear-to-l from-gold-300 to-gold-600 shadow-[0_0_12px_rgba(212,175,55,.6)]" />
        {subtitle ? <p className="mt-1 text-sm text-ink-300">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  title,
  action,
  children,
  className,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("card", className)}>
      {title || action ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title ? <h2 className="text-base font-semibold text-gold-400">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="card group relative overflow-hidden hover:-translate-y-0.5">
      <div className="pointer-events-none absolute -left-10 -top-10 h-24 w-24 rounded-full bg-gold-500/10 blur-2xl transition duration-500 group-hover:bg-gold-500/20" />
      <div className="text-xs text-ink-300">{label}</div>
      <div className="mt-2 text-2xl font-bold text-gold-400 transition group-hover:drop-shadow-[0_0_10px_rgba(212,175,55,.5)]">
        {typeof value === "string" && /^[\d٠-٩,.٬]+$/.test(value) ? <CountUp value={value} /> : value}
      </div>
      {hint ? <div className="mt-1 text-xs text-ink-400">{hint}</div> : null}
    </div>
  );
}

const badgeTones = {
  gold: "border-gold-700 bg-gold-500/10 text-gold-300",
  green: "border-emerald-800 bg-emerald-500/10 text-emerald-300",
  red: "border-red-900 bg-red-500/10 text-red-300",
  gray: "border-ink-600 bg-ink-800 text-ink-300",
  blue: "border-sky-900 bg-sky-500/10 text-sky-300",
} as const;

export function Badge({
  tone = "gray",
  children,
  title,
}: {
  tone?: keyof typeof badgeTones;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={clsx("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs", badgeTones[tone])}
    >
      {children}
    </span>
  );
}

const noticeTones = {
  info: { cls: "border-sky-900/70 bg-sky-950/40 text-sky-200", Icon: Info },
  warn: { cls: "border-gold-700/70 bg-gold-500/5 text-gold-300", Icon: AlertTriangle },
  error: { cls: "border-red-900/70 bg-red-950/40 text-red-200", Icon: XCircle },
  success: { cls: "border-emerald-900/70 bg-emerald-950/40 text-emerald-200", Icon: CheckCircle2 },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof noticeTones;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { cls, Icon } = noticeTones[tone];
  return (
    <div className={clsx("flex gap-3 rounded-xl border p-4 text-sm leading-7", cls, className)}>
      <Icon className="mt-1 h-4 w-4 shrink-0" />
      <div>
        {title ? <div className="font-semibold">{title}</div> : null}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-ink-600 p-10 text-center">
      <div className="text-base font-semibold text-ink-200">{title}</div>
      {description ? <div className="mx-auto mt-2 max-w-lg text-sm text-ink-400">{description}</div> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function List({ items, empty = "—" }: { items: string[]; empty?: string }) {
  if (!items?.length) return <p className="text-sm text-ink-400">{empty}</p>;
  return (
    <ul className="list-inside list-disc space-y-1 text-sm leading-7 text-ink-200 marker:text-gold-500">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

export function Pagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (p: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-center gap-2 text-sm">
      {page > 1 ? (
        <Link className="btn-ghost" href={hrefFor(page - 1)}>
          السابق
        </Link>
      ) : null}
      <span className="text-ink-300">
        صفحة {page} من {pageCount}
      </span>
      {page < pageCount ? (
        <Link className="btn-ghost" href={hrefFor(page + 1)}>
          التالي
        </Link>
      ) : null}
    </div>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-gold-500 text-lg font-black text-black shadow-[0_0_18px_-4px_rgba(212,175,55,.7)]">
        ص
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/60 to-transparent [animation:logo-shine_4.5s_ease-in-out_infinite]" />
      </div>
      {!compact ? (
        <div className="leading-tight">
          <div className="text-sm font-bold">
            <span className="gold-text" dir="ltr">AS</span>عد
          </div>
          <div className="text-[11px] text-ink-400">Competitor Intelligence</div>
        </div>
      ) : null}
    </div>
  );
}
