-- =====================================================================
-- ASعد Competitor Intelligence — المخطط الأساسي
-- يُشغَّل مرة واحدة على مشروع Supabase جديد (SQL Editor أو supabase db push)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- الأدوار
-- admin   : كل شيء + إدارة المستخدمين والإعدادات
-- analyst : إدارة المنافسين، جلب الإعلانات، تشغيل التحليلات
-- viewer  : قراءة فقط
-- ---------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('admin', 'analyst', 'viewer');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- الملفات الشخصية
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  role        public.app_role not null default 'viewer',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- أول مستخدم يُنشأ في النظام يصبح admin تلقائياً، والبقية viewer
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_first boolean;
begin
  select not exists (select 1 from public.profiles) into is_first;
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case
      when is_first then 'admin'::public.app_role
      else coalesce((new.raw_app_meta_data ->> 'role')::public.app_role, 'viewer'::public.app_role)
    end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- دالة مساعدة للتحقق من الدور داخل سياسات RLS (security definer لتجنّب التكرار الذاتي)
create or replace function public.has_role(roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role = any (roles)
  );
$$;

revoke all on function public.has_role(public.app_role[]) from public;
grant execute on function public.has_role(public.app_role[]) to authenticated;

-- ---------------------------------------------------------------------
-- المنافسون
-- ---------------------------------------------------------------------
create table if not exists public.competitors (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 1 and 160),
  industry        text,
  country         text not null default 'IQ',
  instagram_url   text,
  facebook_url    text,
  website_url     text,
  meta_page_ids   text[] not null default '{}',
  tags            text[] not null default '{}',
  notes           text,
  status          text not null default 'active' check (status in ('active', 'archived')),
  last_fetched_at timestamptz,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists competitors_status_idx on public.competitors (status);
create index if not exists competitors_name_fts_idx on public.competitors using gin (to_tsvector('simple', name));

-- ---------------------------------------------------------------------
-- الإعلانات (من Meta Ad Library API أو مُدخلة يدوياً من مصدر عام)
-- ---------------------------------------------------------------------
create table if not exists public.ads (
  id                 uuid primary key default gen_random_uuid(),
  competitor_id      uuid not null references public.competitors (id) on delete cascade,
  source             text not null check (source in ('meta_ad_library', 'manual')),
  ad_archive_id      text,
  page_id            text,
  page_name          text,
  body               text,
  link_title         text,
  link_caption       text,
  link_description   text,
  library_url        text,
  image_url          text,
  landing_url        text,
  platforms          text[] not null default '{}',
  languages          text[] not null default '{}',
  start_date         timestamptz,
  stop_date          timestamptz,
  is_active          boolean not null default true,
  -- الحقول التالية تملؤها Meta فقط للإعلانات السياسية/القضايا أو الإعلانات الموجّهة للاتحاد الأوروبي.
  spend_lower        numeric,
  spend_upper        numeric,
  impressions_lower  bigint,
  impressions_upper  bigint,
  currency           text,
  eu_total_reach     bigint,
  target_ages        text,
  target_gender      text,
  target_locations   jsonb,
  raw                jsonb,
  manual_note        text,
  created_by         uuid references public.profiles (id) on delete set null,
  fetched_at         timestamptz not null default now(),
  created_at         timestamptz not null default now(),
  unique (competitor_id, ad_archive_id)
);

create index if not exists ads_competitor_idx on public.ads (competitor_id);
create index if not exists ads_active_idx on public.ads (is_active);
create index if not exists ads_start_idx on public.ads (start_date desc);

-- ---------------------------------------------------------------------
-- سجل عمليات الجلب
-- ---------------------------------------------------------------------
create table if not exists public.fetch_runs (
  id             uuid primary key default gen_random_uuid(),
  competitor_id  uuid not null references public.competitors (id) on delete cascade,
  status         text not null check (status in ('success', 'no_data', 'failed', 'skipped')),
  ads_found      integer not null default 0,
  ads_upserted   integer not null default 0,
  countries      text[] not null default '{}',
  page_ids       text[] not null default '{}',
  message        text,
  error_code     text,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists fetch_runs_competitor_idx on public.fetch_runs (competitor_id, created_at desc);

-- ---------------------------------------------------------------------
-- سجل التحليلات
-- ---------------------------------------------------------------------
create table if not exists public.analyses (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null check (kind in ('content', 'audience', 'budget', 'comparison')),
  title           text not null,
  competitor_ids  uuid[] not null,
  status          text not null default 'completed' check (status in ('completed', 'failed')),
  result          jsonb,
  input_summary   jsonb,
  provider        text,
  model           text,
  error           text,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

create index if not exists analyses_created_idx on public.analyses (created_at desc);
create index if not exists analyses_competitors_idx on public.analyses using gin (competitor_ids);

-- ---------------------------------------------------------------------
-- الإعدادات (المفاتيح السرية تُخزَّن مشفّرة بـ AES-256-GCM من التطبيق)
-- لا توجد أي سياسة RLS لهذا الجدول => لا يصل إليه إلا مفتاح الخدمة على الخادم.
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  key         text primary key,
  value       text,
  is_secret   boolean not null default false,
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- سجل التدقيق
-- ---------------------------------------------------------------------
create table if not exists public.audit_log (
  id          bigserial primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity      text,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists audit_log_created_idx on public.audit_log (created_at desc);

-- ---------------------------------------------------------------------
-- updated_at تلقائي
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists competitors_touch on public.competitors;
create trigger competitors_touch before update on public.competitors
  for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles     enable row level security;
alter table public.competitors  enable row level security;
alter table public.ads          enable row level security;
alter table public.fetch_runs   enable row level security;
alter table public.analyses     enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_log    enable row level security;

-- profiles: المستخدم يرى نفسه، والمدير يرى الجميع. التعديل عبر مفتاح الخدمة فقط (لوحة الإدارة).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(array['admin']::public.app_role[]));

-- competitors
drop policy if exists competitors_select on public.competitors;
create policy competitors_select on public.competitors for select to authenticated
  using (public.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));

drop policy if exists competitors_insert on public.competitors;
create policy competitors_insert on public.competitors for insert to authenticated
  with check (public.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists competitors_update on public.competitors;
create policy competitors_update on public.competitors for update to authenticated
  using (public.has_role(array['admin', 'analyst']::public.app_role[]))
  with check (public.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists competitors_delete on public.competitors;
create policy competitors_delete on public.competitors for delete to authenticated
  using (public.has_role(array['admin']::public.app_role[]));

-- ads
drop policy if exists ads_select on public.ads;
create policy ads_select on public.ads for select to authenticated
  using (public.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));

drop policy if exists ads_insert on public.ads;
create policy ads_insert on public.ads for insert to authenticated
  with check (public.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists ads_update on public.ads;
create policy ads_update on public.ads for update to authenticated
  using (public.has_role(array['admin', 'analyst']::public.app_role[]))
  with check (public.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists ads_delete on public.ads;
create policy ads_delete on public.ads for delete to authenticated
  using (public.has_role(array['admin', 'analyst']::public.app_role[]));

-- fetch_runs
drop policy if exists fetch_runs_select on public.fetch_runs;
create policy fetch_runs_select on public.fetch_runs for select to authenticated
  using (public.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));

drop policy if exists fetch_runs_insert on public.fetch_runs;
create policy fetch_runs_insert on public.fetch_runs for insert to authenticated
  with check (public.has_role(array['admin', 'analyst']::public.app_role[]));

-- analyses
drop policy if exists analyses_select on public.analyses;
create policy analyses_select on public.analyses for select to authenticated
  using (public.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));

drop policy if exists analyses_insert on public.analyses;
create policy analyses_insert on public.analyses for insert to authenticated
  with check (public.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists analyses_delete on public.analyses;
create policy analyses_delete on public.analyses for delete to authenticated
  using (public.has_role(array['admin']::public.app_role[]) or created_by = auth.uid());

-- audit_log: قراءة للمدير فقط، والكتابة عبر مفتاح الخدمة
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select to authenticated
  using (public.has_role(array['admin']::public.app_role[]));

-- app_settings: عمداً بلا سياسات (رفض كامل لـ anon/authenticated)

-- دالة المشغّل لا يجب أن تكون قابلة للاستدعاء عبر RPC
revoke all on function public.handle_new_user() from public, anon, authenticated;
