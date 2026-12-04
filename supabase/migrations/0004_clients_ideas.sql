-- مساحات العملاء + نوع تحليل «الأفكار الإعلانية»
create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 160),
  industry    text,
  brief       text,
  status      text not null default 'active' check (status in ('active', 'archived')),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists clients_touch on public.clients;
create trigger clients_touch before update on public.clients
  for each row execute function public.touch_updated_at();

alter table public.competitors add column if not exists client_id uuid references public.clients (id) on delete set null;
create index if not exists competitors_client_idx on public.competitors (client_id);

alter table public.analyses add column if not exists client_id uuid references public.clients (id) on delete set null;
create index if not exists analyses_client_idx on public.analyses (client_id);

alter table public.analyses drop constraint if exists analyses_kind_check;
alter table public.analyses add constraint analyses_kind_check
  check (kind in ('content', 'audience', 'budget', 'comparison', 'ideas'));

alter table public.clients enable row level security;

drop policy if exists clients_select on public.clients;
create policy clients_select on public.clients for select to authenticated
  using (private.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));
drop policy if exists clients_insert on public.clients;
create policy clients_insert on public.clients for insert to authenticated
  with check (private.has_role(array['admin', 'analyst']::public.app_role[]));
drop policy if exists clients_update on public.clients;
create policy clients_update on public.clients for update to authenticated
  using (private.has_role(array['admin', 'analyst']::public.app_role[]))
  with check (private.has_role(array['admin', 'analyst']::public.app_role[]));
drop policy if exists clients_delete on public.clients;
create policy clients_delete on public.clients for delete to authenticated
  using (private.has_role(array['admin']::public.app_role[]));
