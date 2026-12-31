-- Disable client activation before rollback. This removes only newly introduced account state.
-- If pilot accounts have stored data, export approved personal snapshots or obtain explicit authorization before dropping.
begin;
drop table public.scope_account_state;
drop function public.scope_account_revision_guard();
drop function public.scope_account_payload_valid(jsonb);
drop table public.scope_account_access;
drop function public.scope_account_enrollment_guard();
commit;
