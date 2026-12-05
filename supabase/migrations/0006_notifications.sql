-- =====================================================================
-- 0006: الإشعارات بالإيميل (تذكيرات الاشتراك + التقرير الأسبوعي)
-- =====================================================================

-- تفضيل المستخدم لاستلام التقارير الأسبوعية
alter table public.profiles add column if not exists email_reports boolean not null default true;

-- سجل الرسائل المرسلة: يمنع إرسال نفس الرسالة مرتين (مفتاح فريد لكل نوع/فترة)
create table if not exists public.email_log (
  id          bigint generated always as identity primary key,
  org_id      uuid references public.organizations (id) on delete cascade,
  kind        text not null,
  dedupe_key  text not null unique,
  recipients  int not null default 0,
  status      text not null default 'sent' check (status in ('sent', 'failed', 'skipped')),
  error       text,
  created_at  timestamptz not null default now()
);
create index if not exists email_log_org_idx on public.email_log (org_id, created_at desc);

-- للخادم فقط (مفتاح الخدمة يتجاوز RLS)؛ لا سياسات للمستخدمين
alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;
