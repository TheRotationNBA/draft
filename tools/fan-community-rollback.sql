-- STAGED rollback. Destructive for actual friend-challenge records; require approved backup before any future production rollback.
begin;
create or replace function public.scope_fan_read_v1(op text,p jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.read_op(op,p)$$;
create or replace function public.scope_fan_competition_v1(op text,p jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.write_op(op,p)$$;
revoke all on function public.scope_fan_read_v1(text,jsonb),public.scope_fan_competition_v1(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.scope_fan_read_v1(text,jsonb) to anon,authenticated;
grant execute on function public.scope_fan_competition_v1(text,jsonb) to authenticated;
drop function if exists scope_fan_private.friend_op(text,jsonb);
drop function if exists scope_fan_private.friend_list(uuid,date);
drop function if exists scope_fan_private.friend_active(uuid,date);
drop function if exists scope_fan_private.friend_attempt(uuid);
drop function if exists scope_fan_private.monthly_gm(jsonb);
drop table if exists scope_fan_private.friend_attempts;
drop table if exists scope_fan_private.friend_challenges;
commit;
