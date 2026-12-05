-- =====================================================================
-- 0008: ستوديو الذكاء الاصطناعي — أعمال المستخدم (نصوص، سيناريوهات، صور، تقويم)
-- =====================================================================
create table if not exists public.studio_items (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  client_id   uuid references public.clients (id) on delete set null,
  tool        text not null check (tool in ('copy', 'video', 'image', 'calendar')),
  title       text not null check (char_length(title) between 1 and 200),
  input       jsonb not null default '{}'::jsonb,
  output      jsonb not null default '{}'::jsonb,
  image_path  text,
  provider    text,
  model       text,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists studio_items_org_idx on public.studio_items (org_id, created_at desc);

drop trigger if exists studio_items_fill_org on public.studio_items;
create trigger studio_items_fill_org before insert on public.studio_items
  for each row execute function private.fill_org_id();
drop trigger if exists studio_items_lock_org on public.studio_items;
create trigger studio_items_lock_org before update on public.studio_items
  for each row execute function private.lock_org_id();

alter table public.studio_items enable row level security;

drop policy if exists studio_select on public.studio_items;
create policy studio_select on public.studio_items for select to authenticated
  using (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst', 'viewer']::public.app_role[]));
drop policy if exists studio_insert on public.studio_items;
create policy studio_insert on public.studio_items for insert to authenticated
  with check (org_id = private.current_org_id() and private.has_role(array['admin', 'analyst']::public.app_role[]));
drop policy if exists studio_delete on public.studio_items;
create policy studio_delete on public.studio_items for delete to authenticated
  using (org_id = private.current_org_id() and (private.has_role(array['admin']::public.app_role[]) or created_by = auth.uid()));

grant select, insert, delete on public.studio_items to authenticated;
