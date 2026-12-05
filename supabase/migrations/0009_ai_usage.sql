-- =====================================================================
-- 0009: سجل استهلاك الذكاء الاصطناعي لاستخدامات لا تُحفظ نتائجها (المساعد الذكي)
-- =====================================================================
create table if not exists public.ai_usage (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references public.organizations (id) on delete cascade,
  user_id     uuid references public.profiles (id) on delete set null,
  kind        text not null check (kind in ('assistant')),
  created_at  timestamptz not null default now()
);
create index if not exists ai_usage_org_time_idx on public.ai_usage (org_id, created_at desc);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
