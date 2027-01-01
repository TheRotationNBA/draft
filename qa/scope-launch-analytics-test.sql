-- Disposable fixture test. No production use.
begin;
insert into rotation_private.launch_analytics_access(user_id,enabled) values
 ('11111111-1111-4111-8111-111111111111',true),
 ('22222222-2222-4222-8222-222222222222',true),
 ('33333333-3333-4333-8333-333333333333',true),
 ('44444444-4444-4444-8444-444444444444',true),
 ('55555555-5555-4555-8555-555555555555',true),
 ('77777777-7777-4777-8777-777777777777',true),
 ('88888888-8888-4888-8888-888888888888',false);
set local role anon;
do $$begin
 begin perform public.scope_launch_analytics_v1('11111111-1111-4111-8111-111111111111');raise exception 'Anonymous RPC accepted';exception when insufficient_privilege then null;end;
 begin perform * from rotation_private.launch_analytics_access;raise exception 'Anonymous gate leaked';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role authenticated;
do $$begin
 begin perform public.scope_launch_analytics_v1('11111111-1111-4111-8111-111111111111');raise exception 'Ordinary role spoofed staff actor';exception when insufficient_privilege then null;end;
 begin perform * from rotation_private.launch_analytics_access;raise exception 'Ordinary gate leaked';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role service_role;
do $$declare v jsonb; denied uuid; begin
 v:=public.scope_launch_analytics_v1('11111111-1111-4111-8111-111111111111');
 if v#>>'{accounts,verified_enrolled_total}'<>'1' or v#>>'{accounts,confirmed_nonstaff_auth_total}'<>'2' then raise exception 'Incorrect verified account counts';end if;
 if v#>>'{site,recorded_days}'<>'2' or v#>>'{site,reported_browser_days}'<>'7' or v#>>'{site,reported_drafts}'<>'3' or v#>>'{site,reported_trades}'<>'3' then raise exception 'Incorrect metric period';end if;
 if v#>>'{features,records}'<>'4' or v#>>'{features,observed_codes}'<>'2' or v#>>'{features,repeat_codes}'<>'1' or v#>>'{features,recorded_days}'<>'2' then raise exception 'Incorrect repeat feature aggregation';end if;
 if v#>>'{engagement,ranked_entries}'<>'1' or v#>>'{engagement,game_choices}'<>'1' or v#>>'{engagement,weekly_entries}'<>'1' then raise exception 'Incorrect engagement counts';end if;
 if v#>>'{publisher,latest,total}'<>'12' or v#>>'{publisher,snapshot_count}'<>'1' then raise exception 'Incorrect publisher snapshot';end if;
 if v::text ~ 'example.test|private-code|Private label|11111111|user_id|email' then raise exception 'Identifier leaked';end if;
 if (public.scope_launch_analytics_v1('22222222-2222-4222-8222-222222222222')->'accounts')<>(v->'accounts') then raise exception 'Second approved admin failed';end if;
 foreach denied in array array['33333333-3333-4333-8333-333333333333'::uuid,'44444444-4444-4444-8444-444444444444'::uuid,'55555555-5555-4555-8555-555555555555'::uuid,'66666666-6666-4666-8666-666666666666'::uuid,'77777777-7777-4777-8777-777777777777'::uuid,'88888888-8888-4888-8888-888888888888'::uuid] loop
  begin perform public.scope_launch_analytics_v1(denied);raise exception 'Unapproved staff or ordinary user accepted';exception when insufficient_privilege then null;end;
 end loop;
end$$;
reset role;
update rotation_private.launch_analytics_access set enabled=false where user_id='11111111-1111-4111-8111-111111111111';
set local role service_role;
do $$begin begin perform public.scope_launch_analytics_v1('11111111-1111-4111-8111-111111111111');raise exception 'Revocation ignored';exception when insufficient_privilege then null;end;end$$;
reset role;
rollback;
