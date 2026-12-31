-- STAGED rollback only. DO NOT run in production with actual fan data without an approved backup/export and authorization.
begin;
drop function if exists public.scope_fan_read_v1(text,jsonb);
drop function if exists public.scope_fan_competition_v1(text,jsonb);
drop function if exists public.scope_fan_ingest_v1(jsonb);
drop function if exists public.scope_fan_publish_poll_v1(jsonb);
drop schema if exists scope_fan_private cascade;
commit;

