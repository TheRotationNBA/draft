-- Run only on the disposable fixture after applying the account candidate.
begin;
insert into public.scope_account_access(user_id) values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
do $$ begin
 begin insert into public.scope_account_access(user_id) values ('33333333-3333-4333-8333-333333333333');raise exception 'Staff enrollment succeeded';exception when insufficient_privilege then null;end;
end $$;
create table public.account_fixture(v jsonb);
insert into public.account_fixture values ('{"version":1,"profile":"Fixture","dashboard":{"version":1,"prefs":{"teams":["NBA:SAS"],"players":[],"ranks":{"NBA":[],"NFL":[]},"sport":"NBA"},"alerts":{"trade":true,"injury":true,"game":false,"news":true,"seen":[]},"watches":{"NBA":[],"NFL":[]}},"favorites":[],"reading":{"sports":[],"cinema":[]},"badges":[],"notification":{"topics":{"trade":false,"injury":false,"fantasy":false,"challenge":false},"quiet":{"enabled":false,"start":"22:00","end":"07:00"}}}'::jsonb);
grant select on public.account_fixture to authenticated;
set local role anon;
do $$ begin
 begin perform * from public.scope_account_state; raise exception 'Anonymous read unexpectedly succeeded'; exception when insufficient_privilege then null;end;
 begin perform * from public.scope_account_access; raise exception 'Anonymous gate read succeeded'; exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true),set_config('request.jwt.claims','{"is_anonymous":false}',true);
do $$ declare p jsonb; n int;
begin
 select v into p from public.account_fixture;
 if not public.scope_account_payload_valid(p) then raise exception 'Fixture rejected';end if;
 if not public.scope_account_payload_valid(jsonb_set(p,'{favorites}','[{"kind":"Game & feature","title":"Daily Challenges","detail":"Daily progress","href":"./daily-challenges.html"}]'::jsonb)) then raise exception 'Daily hub favorite rejected';end if;
 if not public.scope_account_payload_valid(jsonb_set(p,'{favorites}','[{"kind":"Game & feature","title":"NBA daily","detail":"Daily trivia","href":"./football.html?quotes=NBA&daily=1#home"}]'::jsonb)) then raise exception 'Daily trivia favorite rejected';end if;
 if public.scope_account_payload_valid(jsonb_set(p,'{favorites}','[{"kind":"Game & feature","title":"Invalid","detail":"Wrong route","href":"./daily-challenges.html?daily=1"}]'::jsonb)) then raise exception 'Wrong daily route accepted';end if;
 if public.scope_account_payload_valid(jsonb_set(p,'{favorites}','[{"kind":"Game & feature","title":"Invalid","detail":"Wrong daily","href":"./football.html?quotes=NBA&daily=1&daily=2#home"}]'::jsonb)) then raise exception 'Duplicate daily parameter accepted';end if;
 if public.scope_account_payload_valid(p||'{"secret":"unsafe"}'::jsonb) then raise exception 'Unknown key accepted';end if;
 if public.scope_account_payload_valid(jsonb_set(p,'{profile}',to_jsonb('UN-abcdefghijklmnopqrstuvwxyz1234567890ABC'::text))) then raise exception 'Secret accepted';end if;
 if public.scope_account_payload_valid(jsonb_set(p,'{dashboard,prefs,sport}','null'::jsonb)) then raise exception 'Null sport accepted';end if;
 if public.scope_account_payload_valid(jsonb_set(p,'{favorites}','[{"kind":"Team","title":"Fixture","detail":"","href":"./sports-center.html?view=my&unknown=value"}]'::jsonb)) then raise exception 'Unknown favorite parameter accepted';end if;
 if not public.scope_account_payload_valid(jsonb_set(p,'{favorites}','[{"kind":"Game & feature","title":"Guide","detail":"","href":"./start-here.html"},{"kind":"Game & feature","title":"Editorial","detail":"","href":"./scope-editorial-growth.html"},{"kind":"Movie","title":"Movie","detail":"","href":"https://www.rottentomatoes.com/m/test_movie"}]'::jsonb)) then raise exception 'Verified public route rejected';end if;
 if (select count(*) from public.scope_account_access)<>1 then raise exception 'Cross-user gate leaked';end if;
 insert into public.scope_account_state(user_id,revision,payload) values ('11111111-1111-4111-8111-111111111111',1,p);
 begin insert into public.scope_account_state(user_id,revision,payload) values ('22222222-2222-4222-8222-222222222222',1,p);raise exception 'Foreign insert succeeded';exception when insufficient_privilege then null;end;
 update public.scope_account_state set revision=2,payload=p where revision=1;get diagnostics n=row_count;if n<>1 then raise exception 'CAS update failed';end if;
 update public.scope_account_state set revision=2,payload=p where revision=1;get diagnostics n=row_count;if n<>0 then raise exception 'Stale revision wrote';end if;
 begin update public.scope_account_state set revision=4;raise exception 'Revision skipped';exception when serialization_failure then null;end;
 begin update public.scope_account_state set user_id='22222222-2222-4222-8222-222222222222';raise exception 'Owner reassignment succeeded';exception when insufficient_privilege then null;end;
 begin delete from public.scope_account_state;raise exception 'Client delete succeeded';exception when insufficient_privilege then null;end;
 begin update public.scope_account_access set enabled=false;raise exception 'Gate modification succeeded';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
do $$ begin if exists(select 1 from public.scope_account_state) then raise exception 'Account A leaked to B';end if;end $$;
select set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
do $$ begin
 if exists(select 1 from public.scope_account_access) then raise exception 'Unapproved membership visible';end if;
 begin insert into public.scope_account_state(user_id,revision,payload) select '33333333-3333-4333-8333-333333333333',1,v from public.account_fixture;raise exception 'Unapproved insert succeeded';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true),set_config('request.jwt.claims','{"is_anonymous":true}',true);
do $$ begin if exists(select 1 from public.scope_account_state) then raise exception 'Anonymous-auth session accepted';end if;end $$;
reset role;
update public.scope_account_access set enabled=false where user_id='11111111-1111-4111-8111-111111111111';
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
do $$ begin if exists(select 1 from public.scope_account_state) then raise exception 'Revoked account data leaked';end if;end $$;
reset role;
rollback;
