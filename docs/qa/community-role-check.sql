-- Admin-only production-safe regression: synthetic identities/rooms/games.
-- Run the entire script as a single transaction; every fixture is rolled back.
-- RPCs are called under both public-facing roles; no actual accounts are used.
begin;
set local statement_timeout = '45s';
set local lock_timeout = '5s';

do $seed$
declare
  opened text:='qa-open-'||gen_random_uuid()::text;
  closed text:='qa-closed-'||gen_random_uuid()::text;
begin
  perform set_config('scope.qa.open_game',opened,true);
  perform set_config('scope.qa.closed_game',closed,true);
  insert into rotation_contests.arena_games(id,s,tip,a,b,phase)
  values(opened,'NBA',now()+interval '3 hours','BOS','NYK','pre'),
        (closed,'NBA',now()-interval '3 hours','BOS','NYK','pre');
  -- Use only a public allowlisted team/prospect in each sport.
  perform set_config('scope.qa.nba_team',(select min(item) from rotation_contests.grade_names where sport='NBA' and kind='team'),true);
  perform set_config('scope.qa.nba_draft',(select min(item) from rotation_contests.grade_names where sport='NBA' and kind='draft'),true);
  perform set_config('scope.qa.nfl_team',(select min(item) from rotation_contests.grade_names where sport='NFL' and kind='team'),true);
  perform set_config('scope.qa.nfl_draft',(select min(item) from rotation_contests.grade_names where sport='NFL' and kind='draft'),true);
end $seed$;

do $check$
declare
  role_name text; league text; owner_id text; other_id text; third_id text;
  card uuid; post jsonb; payload jsonb; response jsonb; row_data jsonb;
  day text:=(now() at time zone 'America/New_York')::date::text;
  code text; open_id text:=current_setting('scope.qa.open_game');
  closed_id text:=current_setting('scope.qa.closed_game');
  author_lineup text; excessive_lineup text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    execute format('set local role %I',role_name);
    if current_user<>role_name then raise exception 'role simulation failed';end if;
    foreach league in array array['NBA','NFL'] loop
      owner_id:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
      other_id:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
      third_id:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
      payload:=jsonb_build_object('kind','Draft','items',jsonb_build_array(jsonb_build_array(current_setting('scope.qa.'||lower(league)||'_team'),'1',current_setting('scope.qa.'||lower(league)||'_draft'))));
      if not (public.scope_fans('invalid',league,'list','{}') ? 'error') then raise exception 'invalid fan key accepted';end if;
      if not (public.scope_fans(owner_id,league,'post',jsonb_build_object('kind','Draft','items',jsonb_build_array(jsonb_build_array('QA_UNKNOWN','1','QA_CUSTOM')))) ? 'error') then raise exception 'unlisted user content accepted';end if;
      post:=public.scope_fans(owner_id,league,'post',payload);
      if post ? 'error' then raise exception 'valid fixture post denied: %',post->>'error';end if;
      select (v->>'id')::uuid into card from jsonb_array_elements(post->'cards') v where (v->>'own')::boolean;
      if card is null then raise exception 'author cannot see fixture post';end if;
      if not (public.scope_fans(owner_id,league,'post',payload) ? 'error') then raise exception 'duplicate fan post accepted';end if;
      if not (public.scope_fans(owner_id,league,'grade',jsonb_build_object('id',card,'mark','5')) ? 'error') then raise exception 'self-grade accepted';end if;
      if not (public.scope_fans(other_id,league,'remove',jsonb_build_object('id',card)) ? 'error') then raise exception 'non-author deleted card';end if;
      if not (public.scope_fans(other_id,league,'grade',jsonb_build_object('id',card,'mark','6')) ? 'error') then raise exception 'out-of-range grade accepted';end if;
      response:=public.scope_fans(other_id,league,'grade',jsonb_build_object('id',card,'mark','4'));
      select v into row_data from jsonb_array_elements(response->'cards') v where v->>'id'=card::text;
      if row_data is null or (row_data->>'own')::boolean or (row_data->>'mine')::int is distinct from 4 or (row_data->>'n')::int is distinct from 1 then raise exception 'authorized grade fixture mismatch';end if;
      response:=public.scope_fans(other_id,league,'grade',jsonb_build_object('id',card,'mark','3'));
      select v into row_data from jsonb_array_elements(response->'cards') v where v->>'id'=card::text;
      if (row_data->>'n')::int is distinct from 1 or (row_data->>'mine')::int is distinct from 3 then raise exception 'grade update duplicated vote';end if;
      response:=public.scope_fans(owner_id,league,'remove',jsonb_build_object('id',card));
      if response ? 'error' or exists(select 1 from jsonb_array_elements(response->'cards') v where v->>'id'=card::text) then raise exception 'author remove failed';end if;
      if not (public.scope_fans(other_id,league,'grade',jsonb_build_object('id',card,'mark','5')) ? 'error') then raise exception 'removed card accepted grade';end if;

      if not (public.scope_arena('invalid','',null,null) ? 'error') then raise exception 'invalid arena key accepted';end if;
      if not (public.scope_arena(owner_id,'poll','1900-01-01','0') ? 'error') then raise exception 'stale arena vote accepted';end if;
      if not (public.scope_arena(owner_id,'pick',closed_id,'BOS') ? 'error') then raise exception 'closed pick accepted';end if;
      if not (public.scope_arena(owner_id,'pick',open_id,'QA_INVALID') ? 'error') then raise exception 'invalid team accepted';end if;
      response:=public.scope_arena(owner_id,'pick',open_id,'BOS');
      select v into row_data from jsonb_array_elements(response->'games') v where v->>'id'=open_id;
      if row_data->>'mine' is distinct from 'BOS' then raise exception 'valid pick missing';end if;
      response:=public.scope_arena(owner_id,'pick',open_id,'NYK');
      select v into row_data from jsonb_array_elements(response->'games') v where v->>'id'=open_id;
      if row_data->>'mine' is distinct from 'BOS' then raise exception 'pick could be overwritten';end if;
      response:=public.scope_arena(other_id,'',null,null);
      select v into row_data from jsonb_array_elements(response->'games') v where v->>'id'=open_id;
      if row_data is null or row_data->>'mine' is not null then raise exception 'other manager sees private choice';end if;

      author_lineup:=case when league='NBA' then '22222' else '00000' end;
      excessive_lineup:=case when league='NBA' then '00000' else '22222' end;
      begin
        perform public.rotation_contest(league,owner_id,excessive_lineup);
        raise exception 'over-budget lineup accepted';
      exception when raise_exception then if sqlerrm<>'Over budget' then raise;end if;end;
      code:=upper(left(replace(gen_random_uuid()::text,'-',''),12));
      response:=public.scope_week(league,owner_id,author_lineup,code);
      if response ? 'error' or (response->>'points')::int<=0 or jsonb_array_length(response->'leaders')<>1 then raise exception 'first weekly invite entry failed';end if;
      response:=public.scope_week(league,other_id,author_lineup,code);
      if response ? 'error' or jsonb_array_length(response->'leaders')<>2 then raise exception 'second weekly invite entry failed';end if;
      response:=public.scope_week(league,third_id,author_lineup,code);
      if response->>'error' is distinct from 'This matchup is full.' then raise exception 'third member joined full weekly invite';end if;
      response:=public.scope_week(league,owner_id,author_lineup,code);
      if response ? 'error' or jsonb_array_length(response->'leaders')<>2 then raise exception 'weekly invite member update failed';end if;
    end loop;
    reset role;
  end loop;
end $check$;
rollback;
select 'PASS: NBA/NFL fan card author isolation, allowed public assets, duplicate prevention, grading ownership/range, closed and immutable arena picks, private pick isolation, contest budget and weekly matchup capacity under anon and authenticated roles; all synthetic records rolled back' as result;
