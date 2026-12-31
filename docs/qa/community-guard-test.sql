-- Production-safe additive checks: one transaction, random fixtures, always rollback.
begin;
set local statement_timeout='60s';
set local lock_timeout='5s';
do $qa$
declare
 role_name text; league_id text; token text; h text; collision text; second_id text; third_id text; second_hash text;
 open_id text; once_id text; done_id text; other_done text; room_id text; mark_card uuid;
 result jsonb; item jsonb; raw_payload jsonb; prior_ctid tid; after_ctid tid; first_lineup text;
begin
 foreach role_name in array array['anon','authenticated'] loop
  -- Seed a disposable rate-limit history and two completed games with colliding public tags.
  token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  h:=encode(sha256(convert_to('arena:'||token,'UTF8')),'hex');
  collision:=left(h,8)||repeat(case when substr(h,9,1)='a' then 'b' else 'a' end,56);
  open_id:='qa-new-'||gen_random_uuid(); once_id:='qa-once-'||gen_random_uuid();
  done_id:='qa-done-'||gen_random_uuid(); other_done:='qa-done-'||gen_random_uuid();
  insert into rotation_contests.arena_games(id,s,tip,a,b,sa,sb,phase)
   values(open_id,'NBA',now()+interval '4 hours','BOS','NYK',null,null,'pre'),
         (once_id,'NBA',now()+interval '4 hours','BOS','NYK',null,null,'pre'),
         (done_id,'NBA',now()-interval '2 days','BOS','NYK',110,90,'post'),
         (other_done,'NBA',now()-interval '2 days','BOS','NYK',110,90,'post');
  insert into rotation_contests.arena_choices(gm,kind,ref,choice,stamp)
   select h,'pick','qa-limit-'||gen_random_uuid(),'BOS',now() from generate_series(1,59);
  insert into rotation_contests.arena_choices(gm,kind,ref,choice,stamp)
   values(h,'pick',once_id,'BOS',now()),(h,'pick',done_id,'BOS',now()-interval '3 days'),
         (collision,'pick',other_done,'NYK',now()-interval '3 days');
  execute format('set local role %I',role_name);
  if current_user<>role_name then raise exception 'role simulation failed';end if;
  result:=public.scope_arena(token,'pick',open_id,'BOS');
  if coalesce(result->>'error','') not like 'Too many new choices%' then raise exception 'burst cap failed: %',result->>'error';end if;
  result:=public.scope_arena(token,'pick',once_id,'NYK');
  if result ? 'error' then raise exception 'existing pick should stay idempotent';end if;
  select v into item from jsonb_array_elements(result->'games') v where v->>'id'=once_id;
  if item->>'mine' is distinct from 'BOS' then raise exception 'existing pick changed';end if;
  if (result->'me'->>'w')::int is distinct from 1 or (result->'me'->>'l')::int is distinct from 0 then raise exception 'short public tag collision mixed identities';end if;
  if result::text like '%'||h||'%' or result::text like '%'||collision||'%' then raise exception 'full identity hash exposed';end if;
  reset role;
  if exists(select 1 from rotation_contests.arena_choices where gm=h and ref=open_id) then raise exception 'burst limit wrote a vote';end if;
  -- Expired minute window permits a new selection.
  update rotation_contests.arena_choices set stamp=now()-interval '90 seconds' where gm=h and stamp=now();
  execute format('set local role %I',role_name);
  result:=public.scope_arena(token,'pick',open_id,'BOS');
  if result ? 'error' then raise exception 'expired rate window blocked user';end if;
  reset role;

  foreach league_id in array array['NBA','NFL'] loop
   token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   second_id:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   third_id:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   second_hash:=encode(sha256(convert_to('fan-card:'||second_id,'UTF8')),'hex');
   raw_payload:=jsonb_build_object('kind','Draft','items',jsonb_build_array(jsonb_build_array(
      (select min(gn.item) from rotation_contests.grade_names gn where gn.sport=league_id and gn.kind='team'),'1',
      (select min(gn.item) from rotation_contests.grade_names gn where gn.sport=league_id and gn.kind='draft'))));
   execute format('set local role %I',role_name);
   result:=public.scope_fans(token,league_id,'grade','{"id":"not-a-uuid","mark":"5"}');
   if result->>'error' is distinct from 'Invalid card ID.' then raise exception 'malformed card id not handled';end if;
   result:=public.scope_fans(token,league_id,'post','{"kind":"Draft","items":[9]}');
   if result->>'error' is distinct from 'Invalid selection.' then raise exception 'malformed fan item not handled';end if;
   result:=public.scope_fans(token,league_id,'post',raw_payload);
   select (v->>'id')::uuid into mark_card from jsonb_array_elements(result->'cards') v where (v->>'own')::boolean;
   if mark_card is null then raise exception 'valid card post missing';end if;
   result:=public.scope_fans(second_id,league_id,'grade',jsonb_build_object('id',mark_card,'mark','4'));
   if result ? 'error' then raise exception 'valid fan grade failed';end if;
   reset role;
   select ctid into prior_ctid from rotation_contests.fan_marks where card=mark_card and manager=second_hash;
   execute format('set local role %I',role_name);
   result:=public.scope_fans(second_id,league_id,'grade',jsonb_build_object('id',mark_card,'mark','4'));
   if result ? 'error' then raise exception 'identical fan grade returned error';end if;
   reset role;
   select ctid into after_ctid from rotation_contests.fan_marks where card=mark_card and manager=second_hash;
   if prior_ctid is distinct from after_ctid then raise exception 'identical grade rewrote row';end if;
   execute format('set local role %I',role_name);
   result:=public.scope_fans(second_id,league_id,'grade',jsonb_build_object('id',mark_card,'mark','3'));
   if result ? 'error' then raise exception 'changed fan grade failed';end if;
   reset role;
   if (select mark from rotation_contests.fan_marks where card=mark_card and manager=second_hash) is distinct from 3 then raise exception 'grade change was not saved';end if;

   first_lineup:=case when league_id='NBA' then '22222' else '00000' end;
   room_id:=upper(left(replace(gen_random_uuid()::text,'-',''),12));
   execute format('set local role %I',role_name);
   result:=public.scope_week(league_id,token,first_lineup,room_id);
   if result ? 'error' then raise exception 'first weekly entry failed';end if;
   result:=public.scope_week(league_id,second_id,first_lineup,room_id);
   if result ? 'error' then raise exception 'second weekly entry failed';end if;
   result:=public.scope_week(league_id,third_id,first_lineup,room_id);
   if result->>'error' is distinct from 'This matchup is full.' then raise exception 'weekly capacity not enforced';end if;
   reset role;
   if exists(select 1 from rotation_contests.results where rotation_contests.results.league=league_id and identity_hash=encode(sha256(convert_to(third_id,'UTF8')),'hex')) then raise exception 'rejected weekly join wrote leaderboard';end if;
   if (select count(*) from rotation_contests.rounds q where q.sport=league_id and q.room=room_id)<>2 then raise exception 'unexpected room entries';end if;
   select ctid into prior_ctid from rotation_contests.rounds q where q.sport=league_id and q.room=room_id and q.gm=upper(left(encode(sha256(convert_to(token,'UTF8')),'hex'),8));
   execute format('set local role %I',role_name);
   result:=public.scope_week(league_id,token,first_lineup,room_id);
   if result ? 'error' then raise exception 'existing member re-entry failed';end if;
   reset role;
   select ctid into after_ctid from rotation_contests.rounds q where q.sport=league_id and q.room=room_id and q.gm=upper(left(encode(sha256(convert_to(token,'UTF8')),'hex'),8));
   if prior_ctid is distinct from after_ctid then raise exception 'same weekly score rewrote row';end if;
  end loop;
 end loop;
end $qa$;
rollback;
select 'PASS: burst rejection and recovery, existing choice integrity, full-hash rank isolation, malformed items, no-op duplicate grades/scores, and no leaderboard side effect from rejected full-room joins, both roles/leagues; fixture transaction rolled back' as result;
