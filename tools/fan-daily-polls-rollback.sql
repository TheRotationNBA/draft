-- STAGED rollback. Removes daily poll data if used after activation; require approval/backup before any production rollback.
begin;
drop function if exists public.scope_daily_fan_poll_account_v1(text,jsonb);
drop function if exists public.scope_daily_fan_poll_read_v1(jsonb);
drop function if exists scope_fan_private.daily_poll_account(text,jsonb);
drop function if exists scope_fan_private.daily_poll_read(jsonb);
drop function if exists scope_fan_private.daily_poll_results(date,text);
drop function if exists scope_fan_private.daily_poll_question(date,text);
drop table if exists scope_fan_private.daily_poll_votes;
drop table if exists scope_fan_private.daily_poll_catalog;
commit;
