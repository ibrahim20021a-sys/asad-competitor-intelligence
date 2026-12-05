-- =====================================================================
-- 0007: عدّاد أحداث عامة بدون بيانات شخصية (زيارات الصفحة الرئيسية، استخدام الأداة المجانية)
-- لا يُخزّن IP ولا نص ولا هوية — النوع والوقت فقط.
-- =====================================================================
create table if not exists public.site_events (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('landing_view', 'signup_view', 'free_tool_run', 'free_tool_cta')),
  created_at  timestamptz not null default now()
);
create index if not exists site_events_kind_time_idx on public.site_events (kind, created_at desc);
alter table public.site_events enable row level security;
revoke all on public.site_events from anon, authenticated;
