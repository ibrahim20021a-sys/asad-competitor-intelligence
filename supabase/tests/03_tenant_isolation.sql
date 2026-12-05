\set ON_ERROR_STOP 1
-- يُشغَّل بعد كل الهجرات + 01_grants. مستخدم سابق (من 02) + مستخدمان جديدان في مساحتين مختلفتين.
insert into auth.users (id,email) values ('00000000-0000-0000-0000-0000000000a1','a@orga.iq'), ('00000000-0000-0000-0000-0000000000b1','b@orgb.iq'), ('00000000-0000-0000-0000-0000000000a2','viewer@orga.iq');
insert into public.organizations (id,name,plan) values ('10000000-0000-4000-8000-00000000000a','Org A','trial'), ('10000000-0000-4000-8000-00000000000b','Org B','trial');
insert into public.organization_members values
 ('10000000-0000-4000-8000-00000000000a','00000000-0000-0000-0000-0000000000a1','admin',now()),
 ('10000000-0000-4000-8000-00000000000b','00000000-0000-0000-0000-0000000000b1','admin',now()),
 ('10000000-0000-4000-8000-00000000000a','00000000-0000-0000-0000-0000000000a2','viewer',now());
update public.profiles set current_org_id='10000000-0000-4000-8000-00000000000a' where id in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');
update public.profiles set current_org_id='10000000-0000-4000-8000-00000000000b' where id='00000000-0000-0000-0000-0000000000b1';

set role authenticated;
-- A يضيف منافساً بدون org_id → يُعبّأ تلقائياً
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false);
insert into public.competitors (name) values ('منافس A');
insert into public.ads (competitor_id, source, body) select id,'manual','إعلان A' from public.competitors where name='منافس A';
select 'A_sees_competitors' k, count(*) from public.competitors;
select 'A_org_filled' k, count(*) from public.competitors where org_id='10000000-0000-4000-8000-00000000000a';
select 'A_ad_org_from_competitor' k, count(*) from public.ads where org_id='10000000-0000-4000-8000-00000000000a';

-- B لا يرى بيانات A ويضيف بياناته
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b1',false);
select 'B_sees_A_competitors' k, count(*) from public.competitors where name='منافس A';
select 'B_sees_A_ads' k, count(*) from public.ads where body='إعلان A';
insert into public.competitors (name) values ('منافس B');
with u as (update public.competitors set name='hack' where name='منافس A' returning 1) select 'B_updated_A' k, count(*) from u;
with d as (delete from public.competitors where name='منافس A' returning 1) select 'B_deleted_A' k, count(*) from d;
do $$ begin
  insert into public.competitors (name, org_id) values ('حقن', '10000000-0000-4000-8000-00000000000a');
  raise exception 'B INSERT INTO A SHOULD FAIL';
exception when insufficient_privilege then raise notice 'B insert into org A blocked: OK';
end $$;
select 'B_sees_profiles' k, count(*) from public.profiles;
select 'B_sees_orgs' k, count(*) from public.organizations;

-- A لا يستطيع نقل صف إلى مساحة B
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false);
do $$ begin
  update public.competitors set org_id='10000000-0000-4000-8000-00000000000b' where name='منافس A';
  raise exception 'MOVE SHOULD FAIL';
exception when others then
  if sqlerrm like 'MOVE SHOULD FAIL' then raise; end if;
  raise notice 'org move blocked: OK (%)', sqlerrm;
end $$;
select 'A_admin_sees_profiles' k, count(*) from public.profiles;
select 'A_sees_members' k, count(*) from public.organization_members;

-- المشاهد في A يقرأ فقط
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a2',false);
select 'viewerA_sees' k, count(*) from public.competitors;
do $$ begin
  insert into public.competitors (name) values ('x');
  raise exception 'VIEWER INSERT SHOULD FAIL';
exception when insufficient_privilege then raise notice 'viewer insert blocked: OK';
end $$;
select 'viewer_sees_members' k, count(*) from public.organization_members;

-- مستخدم أُزيل من مساحته يفقد الوصول
reset role;
delete from public.organization_members where user_id='00000000-0000-0000-0000-0000000000a2';
set role authenticated;
select 'removed_user_sees' k, count(*) from public.competitors;
