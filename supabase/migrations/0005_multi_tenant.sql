-- =====================================================================
-- 0005: تحويل المنصة إلى متعددة الشركات (SaaS)
-- كل بيانات المنافسين/الإعلانات/التحليلات تتبع «مساحة عمل» (organization)،
-- والعزل مفروض في قاعدة البيانات: المستخدم يرى فقط مساحة عمله الحالية.
-- البيانات الموجودة تنتقل تلقائياً إلى مساحة «اصعد».
-- =====================================================================

create table if not exists public.organizations (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(name) between 1 and 160),
  plan           text not null default 'trial' check (plan in ('trial', 'starter', 'pro', 'agency')),
  status         text not null default 'active' check (status in ('active', 'suspended')),
  trial_ends_at  timestamptz,
  paid_until     timestamptz,
  contact_phone  text,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

drop trigger if exists organizations_touch on public.organizations;
create trigger organizations_touch before update on public.organizations
  for each row execute function public.touch_updated_at();

create table if not exists public.organization_members (
  org_id      uuid not null references public.organizations (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        public.app_role not null default 'viewer',
  created_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists org_members_user_idx on public.organization_members (user_id);

alter table public.profiles add column if not exists current_org_id uuid references public.organizations (id) on delete set null;
alter table public.profiles add column if not exists is_platform_admin boolean not null default false;

-- نقل البيانات الحالية إلى مساحة «اصعد» (مرة واحدة)
do $$
declare o uuid;
begin
  if exists (select 1 from public.profiles) and not exists (select 1 from public.organizations) then
    insert into public.organizations (name, plan, paid_until)
    values ('اصعد للإعلانات والتسويق الرقمي', 'agency', now() + interval '100 years')
    returning id into o;
    insert into public.organization_members (org_id, user_id, role)
      select o, id, role from public.profiles;
    update public.profiles set current_org_id = o;
    update public.profiles set is_platform_admin = true where role = 'admin';
  end if;
end $$;

-- org_id على كل الجداول التشغيلية
alter table public.clients     add column if not exists org_id uuid references public.organizations (id) on delete cascade;
alter table public.competitors add column if not exists org_id uuid references public.organizations (id) on delete cascade;
alter table public.ads         add column if not exists org_id uuid references public.organizations (id) on delete cascade;
alter table public.fetch_runs  add column if not exists org_id uuid references public.organizations (id) on delete cascade;
alter table public.analyses    add column if not exists org_id uuid references public.organizations (id) on delete cascade;
alter table public.audit_log   add column if not exists org_id uuid references public.organizations (id) on delete set null;

do $$
declare o uuid;
begin
  select id into o from public.organizations order by created_at limit 1;
  if o is not null then
    update public.clients     set org_id = o where org_id is null;
    update public.competitors set org_id = o where org_id is null;
    update public.ads         set org_id = o where org_id is null;
    update public.fetch_runs  set org_id = o where org_id is null;
    update public.analyses    set org_id = o where org_id is null;
    update public.audit_log   set org_id = o where org_id is null;
  end if;
end $$;

alter table public.clients     alter column org_id set not null;
alter table public.competitors alter column org_id set not null;
alter table public.ads         alter column org_id set not null;
alter table public.fetch_runs  alter column org_id set not null;
alter table public.analyses    alter column org_id set not null;

create index if not exists clients_org_idx     on public.clients (org_id);
create index if not exists competitors_org_idx on public.competitors (org_id);
create index if not exists ads_org_idx         on public.ads (org_id);
create index if not exists fetch_runs_org_idx  on public.fetch_runs (org_id);
create index if not exists analyses_org_idx    on public.analyses (org_id);
create index if not exists audit_org_idx       on public.audit_log (org_id, created_at desc);

-- ---------------------------------------------------------------------
-- دوال العزل
-- ---------------------------------------------------------------------
create or replace function private.current_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.current_org_id
  from public.profiles p
  join public.organization_members m on m.org_id = p.current_org_id and m.user_id = p.id
  where p.id = auth.uid() and p.is_active;
$$;

-- الدور الآن = دور المستخدم داخل مساحة عمله الحالية
create or replace function private.has_role(roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.organization_members m on m.org_id = p.current_org_id and m.user_id = p.id
    where p.id = auth.uid() and p.is_active and m.role = any (roles)
  );
$$;

revoke all on function private.current_org_id() from public, anon;
grant execute on function private.current_org_id() to authenticated;
revoke all on function private.has_role(public.app_role[]) from public, anon;
grant execute on function private.has_role(public.app_role[]) to authenticated;

-- تعبئة org_id تلقائياً عند الإدراج (من مساحة المستخدم، أو من المنافس للإعلانات)
create or replace function private.fill_org_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.org_id is null and tg_table_name in ('ads', 'fetch_runs') then
    select c.org_id into new.org_id from public.competitors c where c.id = new.competitor_id;
  end if;
  if new.org_id is null then
    new.org_id := private.current_org_id();
  end if;
  if new.org_id is null then
    raise exception 'لا توجد مساحة عمل نشطة لهذا المستخدم';
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['clients', 'competitors', 'ads', 'fetch_runs', 'analyses'] loop
    execute format('drop trigger if exists %I_fill_org on public.%I', t, t);
    execute format('create trigger %I_fill_org before insert on public.%I for each row execute function private.fill_org_id()', t, t);
  end loop;
end $$;

-- منع نقل صف إلى مساحة أخرى بالتعديل
create or replace function private.lock_org_id()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.org_id is distinct from old.org_id then
    raise exception 'لا يمكن نقل البيانات بين مساحات العمل';
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['clients', 'competitors', 'ads', 'fetch_runs', 'analyses'] loop
    execute format('drop trigger if exists %I_lock_org on public.%I', t, t);
    execute format('create trigger %I_lock_org before update on public.%I for each row execute function private.lock_org_id()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- سياسات RLS: كل صف مقيّد بمساحة العمل الحالية + الدور
-- ---------------------------------------------------------------------
alter table public.organizations        enable row level security;
alter table public.organization_members enable row level security;

drop policy if exists orgs_select on public.organizations;
create policy orgs_select on public.organizations for select to authenticated
  using (exists (select 1 from public.organization_members m where m.org_id = organizations.id and m.user_id = auth.uid()));

drop policy if exists org_members_select on public.organization_members;
create policy org_members_select on public.organization_members for select to authenticated
  using (user_id = auth.uid() or (org_id = private.current_org_id() and private.has_role(array['admin']::public.app_role[])));

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or (
      private.has_role(array['admin']::public.app_role[])
      and exists (select 1 from public.organization_members m where m.user_id = profiles.id and m.org_id = private.current_org_id())
    )
  );

do $$
declare
  t text;
  r_all  text := 'array[''admin'', ''analyst'', ''viewer'']::public.app_role[]';
  r_edit text := 'array[''admin'', ''analyst'']::public.app_role[]';
  r_adm  text := 'array[''admin'']::public.app_role[]';
begin
  foreach t in array array['clients', 'competitors', 'ads'] loop
    execute format('drop policy if exists %I_select on public.%I', t, t);
    execute format('create policy %I_select on public.%I for select to authenticated using (org_id = private.current_org_id() and private.has_role(%s))', t, t, r_all);
    execute format('drop policy if exists %I_insert on public.%I', t, t);
    execute format('create policy %I_insert on public.%I for insert to authenticated with check (org_id = private.current_org_id() and private.has_role(%s))', t, t, r_edit);
    execute format('drop policy if exists %I_update on public.%I', t, t);
    execute format('create policy %I_update on public.%I for update to authenticated using (org_id = private.current_org_id() and private.has_role(%s)) with check (org_id = private.current_org_id() and private.has_role(%s))', t, t, r_edit, r_edit);
  end loop;
end $$;

drop policy if exists clients_delete on public.clients;
create policy clients_delete on public.clients for delete to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin']::public.app_role[]));
drop policy if exists competitors_delete on public.competitors;
create policy competitors_delete on public.competitors for delete to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin']::public.app_role[]));
drop policy if exists ads_delete on public.ads;
create policy ads_delete on public.ads for delete to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists fetch_runs_select on public.fetch_runs;
create policy fetch_runs_select on public.fetch_runs for select to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));
drop policy if exists fetch_runs_insert on public.fetch_runs;
create policy fetch_runs_insert on public.fetch_runs for insert to authenticated
  with check (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst']::public.app_role[]));

drop policy if exists analyses_select on public.analyses;
create policy analyses_select on public.analyses for select to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));
drop policy if exists analyses_insert on public.analyses;
create policy analyses_insert on public.analyses for insert to authenticated
  with check (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst']::public.app_role[]));
drop policy if exists analyses_delete on public.analyses;
create policy analyses_delete on public.analyses for delete to authenticated
  using (org_id = private.current_org_id() and (private.has_role(array['admin']::public.app_role[]) or created_by = auth.uid()));

drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin']::public.app_role[]));
