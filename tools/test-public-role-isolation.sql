-- Run as a project database administrator. Simulates the public Data API
-- database roles, uses only random synthetic locker keys, and rolls back.
-- No real user, staff account, room, or locker is changed.
begin;
set local role anon;
do $qa$
declare
  a text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  b text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  v jsonb; payload text:=repeat('Q',48); payload2 text:=repeat('A',48);
begin
  begin execute 'select 1 from rotation_private.lockers limit 0'; raise exception 'private locker table access accepted'; exception when insufficient_privilege then null; end;
  begin execute 'select 1 from rotation_contests.clubs limit 0'; raise exception 'private league table access accepted'; exception when insufficient_privilege then null; end;
  begin perform public.scope_competition_v1('admin_stats',a,'{}'::jsonb,null::uuid); raise exception 'competition admin RPC accessible to anon'; exception when insufficient_privilege then null; end;
  begin perform public.scope_playbook_v1('admin_list',a,'{}'::jsonb,null::uuid); raise exception 'playbook admin RPC accessible to anon'; exception when insufficient_privilege then null; end;
  v:=public.rotation_sync(a,payload,0);
  if v->>'body' is distinct from payload or (v->>'rev')::int is distinct from 1 then raise exception 'create failed'; end if;
  if public.rotation_sync(b,null,0) is not null then raise exception 'unrelated key reads locker';end if;
  if public.rotation_remove(b,1) then raise exception 'unrelated key removes locker';end if;
  begin
    perform public.rotation_sync(a,payload2,0);
    raise exception 'stale version accepted';
  exception when raise_exception then if sqlerrm<>'Version conflict' then raise;end if;end;
  v:=public.rotation_sync(a,payload2,1);
  if v->>'body' is distinct from payload2 or (v->>'rev')::int is distinct from 2 then raise exception 'revision update failed';end if;
  if public.rotation_remove(a,1) then raise exception 'stale revision removed locker';end if;
  if not public.rotation_remove(a,2) then raise exception 'authorized remove failed';end if;
  if public.rotation_sync(a,null,0) is not null then raise exception 'deleted locker remains';end if;
end $qa$;
reset role;
set local role authenticated;
do $qa$
declare a text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
begin
  begin execute 'select 1 from rotation_private.lockers limit 0'; raise exception 'authenticated private locker table access accepted'; exception when insufficient_privilege then null; end;
  begin execute 'select 1 from rotation_contests.clubs limit 0'; raise exception 'authenticated private league table access accepted'; exception when insufficient_privilege then null; end;
  begin perform public.scope_competition_v1('admin_stats',a,'{}'::jsonb,null::uuid); raise exception 'competition admin RPC accessible to authenticated'; exception when insufficient_privilege then null; end;
  begin perform public.scope_playbook_v1('admin_list',a,'{}'::jsonb,null::uuid); raise exception 'playbook admin RPC accessible to authenticated'; exception when insufficient_privilege then null; end;
end $qa$;
rollback;
select 'PASS: anonymous and authenticated role isolation, service-only admin RPCs denied, unrelated locker key denied, stale revisions rejected, valid revision updated and deleted; rolled back' as result;
