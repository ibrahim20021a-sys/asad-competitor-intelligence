-- نقل دالة التحقق من الدور خارج مخطط public حتى لا تُستدعى عبر /rest/v1/rpc
-- (السياسات تشير للدالة بمعرّفها الداخلي فتبقى تعمل بعد النقل)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.has_role(public.app_role[]) set schema private;
revoke all on function private.has_role(public.app_role[]) from public, anon;
grant execute on function private.has_role(public.app_role[]) to authenticated;

alter function public.touch_updated_at() set search_path = public;
