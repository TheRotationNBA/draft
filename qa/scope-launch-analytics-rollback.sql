-- Disable/remove staged edge and UI capability first; no source metrics or Auth accounts are deleted.
-- Rollback removes only the new read capability and its explicit staff enrollment gate.
begin;
drop function public.scope_launch_analytics_v1(uuid);
drop table rotation_private.launch_analytics_access;
commit;
