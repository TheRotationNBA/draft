-- Production-compatible isolated test. All created rows are rolled back by the inner exception.
-- No public league or member is modified; random secrets are never printed.
-- RPCs execute as the actual database API roles; only test setup/clock helpers use the administrator role.
DO $test$
<<qa>>
DECLARE
 api_role text; sp text; tokens text[]; guest text; code text; result jsonb; d jsonb; rr jsonb; cfg jsonb;
 cap int; i int; turn int; owner int; p text; drop_p text; new_p text; deal text; other_p text; old_lock timestamptz;
BEGIN
 BEGIN
 FOREACH api_role IN ARRAY ARRAY['anon','authenticated'] LOOP
 FOREACH sp IN ARRAY ARRAY['NBA','NFL'] LOOP
  cap:=CASE WHEN sp='NBA' THEN 4 ELSE 2 END;
  tokens:=ARRAY(SELECT replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','') FROM generate_series(1,cap));
  guest:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  cfg:=jsonb_build_object('trades','Review','deadline',2,'duration',2,'hours',24,'clock',0,'days',1,'starters',1,'rounds',2,'format','Classic','budget',0,'faab',100,'keep',0,'opponents',1,'slots','[]'::jsonb,'automatic','no','playoffs','no');
  rr:=jsonb_build_object('mode','Points','stack',false,'weights',(SELECT jsonb_agg(CASE WHEN x=1 THEN 1 ELSE 0 END) FROM generate_series(1,CASE WHEN sp='NBA' THEN 16 ELSE 23 END) x),'thresholds','[300,100,100]'::jsonb,'custom','[]'::jsonb,'tiers',CASE WHEN sp='NBA' THEN '[[11,4,10]]'::jsonb ELSE '[[0,400,5]]'::jsonb END,'config',cfg);
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'new','',jsonb_build_object('name','QA Team 1','title','Isolated automated QA','cap',cap,'rules',rr)); 
  RESET ROLE;
  IF result?'error' OR result#>>'{data,stage}'<>'lobby' THEN RAISE EXCEPTION '% create failure: %',sp,result->>'error';END IF;
  code:=result#>>'{data,room}';
  FOR i IN 2..cap LOOP
   EXECUTE format('set local role %I', api_role);
   result:=public.scope_club(sp,tokens[i],'join',code,jsonb_build_object('name','QA Team '||i));
   RESET ROLE;
   IF (result->>'me')::int<>i THEN RAISE EXCEPTION '% join failed',sp;END IF;
  END LOOP;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[2],'rules',code,jsonb_build_object('rules',rr));
  RESET ROLE;
  IF NOT result?'error' THEN RAISE EXCEPTION 'Unauthorized rule edit accepted';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,guest,'view',code,'{}');
  RESET ROLE;
  IF (result->>'me')::int<>0 OR result->'data'?'picks' THEN RAISE EXCEPTION 'Guest saw private roster';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[2],'draft',code,'{}');
  RESET ROLE;
  IF NOT result?'error' THEN RAISE EXCEPTION 'Unauthorized draft start';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'draft',code,'{}');
  RESET ROLE;
  IF result#>>'{data,stage}'<>'draft' THEN RAISE EXCEPTION '% draft start failure %',sp,result->>'error';END IF;
  FOR turn IN 0..cap*2-1 LOOP
   owner:=rotation_contests.owner_at(turn,cap);
   d:=result->'data';
   SELECT player INTO p FROM rotation_contests.pool WHERE sport=sp AND club IS NOT NULL AND primary_pos<>'QB' AND NOT (d->'picks'?player) ORDER BY player LIMIT 1;
   IF p IS NULL THEN RAISE EXCEPTION 'Pool missing';END IF;
   IF turn=0 THEN
    EXECUTE format('set local role %I', api_role);
    result:=public.scope_club(sp,tokens[2],'pick',code,jsonb_build_object('turn',turn,'player',p));
    RESET ROLE;
    IF NOT result?'error' THEN RAISE EXCEPTION 'Wrong turn accepted';END IF;
   END IF;
   EXECUTE format('set local role %I', api_role);
   result:=public.scope_club(sp,tokens[owner],'pick',code,jsonb_build_object('turn',turn,'player',p));
   RESET ROLE;
   IF result?'error' THEN RAISE EXCEPTION '% draft failed at turn %: %',sp,turn,result->>'error';END IF;
   IF turn=0 THEN
    EXECUTE format('set local role %I', api_role);
    result:=public.scope_club(sp,tokens[2],'pick',code,jsonb_build_object('turn',1,'player',p));
    RESET ROLE;
    IF NOT result?'error' THEN RAISE EXCEPTION 'Duplicate pick accepted';END IF;
    EXECUTE format('set local role %I', api_role);
    result:=public.scope_club(sp,tokens[1],'view',code,'{}');
    RESET ROLE;
   END IF;
  END LOOP;
  d:=result->'data';
  IF d->>'stage'<>'ready' OR jsonb_array_length(d->'picks')<>cap*2 THEN RAISE EXCEPTION 'Draft did not complete';END IF;
  p:=d->'picks'->>0;other_p:=d->'picks'->>1;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'offer',code,jsonb_build_object('to',2,'give',p,'get',other_p));
  RESET ROLE;
  IF result?'error' THEN RAISE EXCEPTION 'Offer failed %',result->>'error';END IF;
  deal:=result#>>'{data,offers,0,id}';
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[2],'respond',code,jsonb_build_object('id',deal,'decision','accept'));
  RESET ROLE;
  IF result#>>'{data,offers,0,status}'<>'review' THEN RAISE EXCEPTION 'Review not requested';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'review',code,jsonb_build_object('id',deal,'decision','accept'));
  RESET ROLE;
  IF result#>>'{data,picks,0}'<>other_p OR result#>>'{data,picks,1}'<>p THEN RAISE EXCEPTION 'Trade did not swap ownership';END IF;
  d:=result->'data';
  drop_p:=d->'picks'->>0;
  SELECT player INTO new_p FROM rotation_contests.pool WHERE sport=sp AND club IS NOT NULL AND primary_pos<>'QB' AND NOT (d->'picks'?player) ORDER BY player LIMIT 1;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'waiver',code,jsonb_build_object('player',new_p,'drop',drop_p,'bid',5));
  RESET ROLE;
  IF result#>>'{data,claim,add}'<>new_p THEN RAISE EXCEPTION 'Waiver claim failed %',result->>'error';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[2],'view',code,'{}');
  RESET ROLE;
  IF result#>>'{data,claim,add}'=new_p OR result->'data'?'claims' THEN RAISE EXCEPTION 'Other owner could see waiver';END IF;
  -- Force a due time on the isolated room only, and exercise the actual overnight waiver function.
  SELECT info INTO d FROM rotation_contests.clubs WHERE rotation_contests.clubs.code=qa.code;
  d:=jsonb_set(d,'{claims,1,due}',to_jsonb(now()-interval '1 minute'));
  d:=rotation_contests.waivers(d);
  IF d->'picks'->>0<>new_p OR d#>>'{spent,1}'<>'5' THEN RAISE EXCEPTION 'Waiver did not settle';END IF;
  UPDATE rotation_contests.clubs AS c SET info=d WHERE c.code=qa.code;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'start',code,jsonb_build_object('lock',now()+interval '1 hour'));
  RESET ROLE;
  IF result#>>'{data,stage}'<>'season' THEN RAISE EXCEPTION 'Season start failed %',result->>'error';END IF;
  d:=result->'data';
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'line',code,jsonb_build_object('list',jsonb_build_array(p)));
  RESET ROLE;
  IF NOT result?'error' THEN RAISE EXCEPTION 'Foreign player lineup accepted';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'line',code,jsonb_build_object('list',d->'active'->'1'));
  RESET ROLE;
  IF result?'error' THEN RAISE EXCEPTION 'Own lineup rejected';END IF;
  -- Only the test room's clock is advanced; this never alters a real league.
  old_lock:=now()-interval '1 minute';
  UPDATE rotation_contests.clubs AS c SET info=jsonb_set(info,'{lock}',to_jsonb(old_lock)) WHERE c.code=qa.code;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'line',code,jsonb_build_object('list',d->'active'->'1'));
  RESET ROLE;
  IF NOT result?'error' THEN RAISE EXCEPTION 'Late lineup accepted';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[2],'finish',code,'{"round":0}');
  RESET ROLE;
  IF NOT result?'error' THEN RAISE EXCEPTION 'Non-commissioner finalization accepted';END IF;
  FOR p IN SELECT b.value FROM jsonb_each(d->'active') a CROSS JOIN LATERAL jsonb_array_elements_text(a.value) b(value) LOOP
   EXECUTE format('set local role %I', api_role);
   result:=public.scope_club(sp,tokens[1],'box',code,jsonb_build_object('round',0,'player',p,'line',(SELECT jsonb_agg(CASE WHEN x=1 THEN 10 ELSE 0 END) FROM generate_series(1,CASE WHEN sp='NBA' THEN 11 ELSE 20 END) x)));
   RESET ROLE;
   IF result?'error' THEN RAISE EXCEPTION 'Box entry rejected %',result->>'error';END IF;
  END LOOP;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[1],'finish',code,'{"round":0}');
  RESET ROLE;
  IF result?'error' OR jsonb_array_length(result#>'{data,past}')<>1 THEN RAISE EXCEPTION 'Finalization failed %',result->>'error';END IF;
  IF (result#>>'{data,lock}')::timestamptz<>(((old_lock AT TIME ZONE 'America/New_York')+make_interval(days=>CASE WHEN sp='NBA' THEN 1 ELSE 7 END)) AT TIME ZONE 'America/New_York') THEN RAISE EXCEPTION 'Incorrect matchup cadence';END IF;
  EXECUTE format('set local role %I', api_role);
  result:=public.scope_club(sp,tokens[2],'view',code,'{}');
  RESET ROLE;
  IF jsonb_array_length(result#>'{data,past}')<>1 THEN RAISE EXCEPTION 'History did not survive reload';END IF;
 END LOOP;
 END LOOP;
 RAISE EXCEPTION USING ERRCODE='Z0001', MESSAGE='Intentional test rollback';
 EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
 END;
END
$test$;
SELECT 'NBA and NFL isolated multiplayer checks passed using anon and authenticated RPC roles; transaction rolled back' AS result;
