\set ON_ERROR_STOP 1
insert into auth.users (id,email) values ('00000000-0000-0000-0000-00000000000a','admin@x.iq');
insert into auth.users (id,email,raw_app_meta_data) values ('00000000-0000-0000-0000-00000000000b','analyst@x.iq','{"role":"analyst"}');
insert into auth.users (id,email) values ('00000000-0000-0000-0000-00000000000c','viewer@x.iq');
select email, role from public.profiles order by email;

-- analyst can insert competitor & ad
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
insert into public.competitors (name, meta_page_ids) values ('منافس 1', '{123456}') returning name;
insert into public.ads (competitor_id, source, ad_archive_id, body) select id,'manual','777','نص' from public.competitors limit 1;
select count(*) as analyst_sees_competitors from public.competitors;
select count(*) as analyst_sees_settings from public.app_settings;
select count(*) as analyst_sees_profiles from public.profiles;

-- viewer: read ok, write denied
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c',false);
select count(*) as viewer_sees_ads from public.ads;
do $$ begin
  insert into public.competitors (name) values ('x');
  raise exception 'VIEWER INSERT SHOULD FAIL';
exception when insufficient_privilege then raise notice 'viewer insert blocked: OK';
end $$;
with d as (delete from public.competitors returning 1) select count(*) as viewer_deleted from d;

-- analyst cannot delete competitor (admin only)
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false);
with d as (delete from public.competitors returning 1) select count(*) as analyst_deleted from d;

-- anonymous sees nothing
select set_config('request.jwt.claim.sub','',false);
select count(*) as anon_sees from public.competitors;

-- admin sees all profiles and can delete
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false);
select count(*) as admin_sees_profiles from public.profiles;
with d as (delete from public.competitors returning 1) select count(*) as admin_deleted from d;
select count(*) as ads_cascaded from public.ads;

-- deactivated admin loses access
reset role;
update public.profiles set is_active=false where email='admin@x.iq';
set role authenticated;
select count(*) as inactive_admin_sees_profiles from public.profiles;
