-- =====================================================================
-- 0011: تيك توك + الإشعارات داخل المنصة + هوية الوكالة (شعار ولون)
-- =====================================================================
alter table public.competitors add column if not exists tiktok_url text;

create table if not exists public.notifications (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references public.organizations (id) on delete cascade,
  kind        text not null,
  title       text not null check (char_length(title) between 1 and 200),
  body        text,
  href        text check (href is null or href like '/%'),
  dedupe_key  text unique,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_org_time_idx on public.notifications (org_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;

alter table public.profiles add column if not exists notifications_read_at timestamptz;

alter table public.organizations add column if not exists logo_url text;
alter table public.organizations add column if not exists brand_color text check (brand_color is null or brand_color ~ '^#[0-9a-fA-F]{6}$');
