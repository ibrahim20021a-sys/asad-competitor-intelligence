-- =====================================================================
-- 0010: مشاركة التقارير برابط + برنامج الإحالة
-- =====================================================================
create table if not exists public.report_shares (
  id          uuid primary key default gen_random_uuid(),
  token       text not null unique check (char_length(token) >= 20),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  kind        text not null check (kind in ('client', 'competitor', 'analysis')),
  target_id   uuid not null,
  views       int not null default 0,
  revoked_at  timestamptz,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists report_shares_target_idx on public.report_shares (org_id, kind, target_id);
alter table public.report_shares enable row level security;
revoke all on public.report_shares from anon, authenticated;

alter table public.organizations add column if not exists referral_code text unique;
alter table public.organizations add column if not exists referred_by uuid references public.organizations (id) on delete set null;
alter table public.organizations add column if not exists referral_rewarded_at timestamptz;
create index if not exists organizations_referred_by_idx on public.organizations (referred_by);
