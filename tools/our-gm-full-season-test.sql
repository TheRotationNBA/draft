-- Full-season production RPC regression. All rooms, archives, and synthetic scores roll back.
DO $season$
<<qa>>
DECLARE
 sp text; tokens text[]; guest text; code text; res jsonb; d jsonb; cfg jsonb; rr jsonb;
 cap int:=4; i int; turn int; owner int; p text; period int; total int; days int; line jsonb; first_lock timestamptz;
 expected_lock timestamptz; keepers text[]; archive jsonb; points int; k int;
BEGIN
 BEGIN
 FOREACH sp IN ARRAY ARRAY['NBA','NFL'] LOOP
  total:=CASE WHEN sp='NBA' THEN 84 ELSE 18 END;
  days:=CASE WHEN sp='NBA' THEN 1 ELSE 7 END;
  tokens:=ARRAY(SELECT replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','') FROM generate_series(1,cap));
  guest:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  cfg:=jsonb_build_object('trades','Review','deadline',total-2,'duration',total,'hours',24,'clock',0,'days',1,'starters',1,'rounds',2,'format','Classic','budget',0,'faab',100,'keep',1,'opponents',1,'slots','[]'::jsonb,'automatic','no','playoffs','yes','median','yes','consolation','On');
  rr:=jsonb_build_object('mode','Points','stack',false,'weights',(SELECT jsonb_agg(CASE WHEN x=1 THEN 1 ELSE 0 END) FROM generate_series(1,CASE WHEN sp='NBA' THEN 16 ELSE 23 END) x),'thresholds','[300,100,100]'::jsonb,'custom','[]'::jsonb,'tiers','[]'::jsonb,'config',cfg);
  res:=public.scope_club(sp,tokens[1],'new','',jsonb_build_object('name','QA Team 1','title','Isolated Season QA','cap',cap,'rules',rr));
  IF res?'error' OR res#>>'{data,stage}'<>'lobby' THEN RAISE EXCEPTION '% create failure',sp;END IF;
  code:=res#>>'{data,room}';
  FOR i IN 2..cap LOOP
   res:=public.scope_club(sp,tokens[i],'join',code,jsonb_build_object('name','QA Team '||i));
   IF (res->>'me')::int<>i THEN RAISE EXCEPTION '% join failure',sp;END IF;
  END LOOP;
  res:=public.scope_club(sp,tokens[1],'draft',code,'{}');
  IF res#>>'{data,stage}'<>'draft' THEN RAISE EXCEPTION '% draft start failure',sp;END IF;
  FOR turn IN 0..cap*2-1 LOOP
   owner:=rotation_contests.owner_at(turn,cap);
   d:=res->'data';
   SELECT player INTO p FROM rotation_contests.pool WHERE sport=sp AND club IS NOT NULL AND primary_pos<>'QB' AND NOT (d->'picks'?player) ORDER BY player LIMIT 1;
   IF p IS NULL THEN RAISE EXCEPTION 'Missing pool'; END IF;
   res:=public.scope_club(sp,tokens[owner],'pick',code,jsonb_build_object('turn',turn,'player',p));
   IF res?'error' THEN RAISE EXCEPTION '% draft failure %',sp,res->>'error';END IF;
  END LOOP;
  IF res#>>'{data,stage}'<>'ready' THEN RAISE EXCEPTION 'Draft incomplete'; END IF;
  res:=public.scope_club(sp,tokens[1],'start',code,jsonb_build_object('lock',now()+interval '1 hour'));
  IF res#>>'{data,stage}'<>'season' THEN RAISE EXCEPTION '% season start failure',sp;END IF;
  -- Synthetic clock crosses US Eastern daylight saving. No real fixtures are changed.
  first_lock:='2026-03-01 08:00:00 America/New_York'::timestamptz;
  UPDATE rotation_contests.clubs c SET info=jsonb_set(info,'{lock}',to_jsonb(first_lock)) WHERE c.code=qa.code;
  FOR period IN 0..total-1 LOOP
   expected_lock:=((first_lock AT TIME ZONE 'America/New_York')+make_interval(days=>period*days)) AT TIME ZONE 'America/New_York';
   res:=public.scope_club(sp,tokens[2],'view',code,'{}'); d:=res->'data';
   IF (d->>'lock')::timestamptz<>expected_lock OR jsonb_array_length(d->'past')<>period OR d->>'stage'<>'season' THEN RAISE EXCEPTION '% period % cadence/history failure',sp,period;END IF;
   IF (d->'stats')<>'{}'::jsonb THEN RAISE EXCEPTION 'Prior stats leaked into next period';END IF;
   res:=public.scope_club(sp,tokens[2],'finish',code,jsonb_build_object('round',period));
   IF NOT res?'error' THEN RAISE EXCEPTION 'Non-commissioner finalized';END IF;
   res:=public.scope_club(sp,tokens[1],'finish',code,jsonb_build_object('round',period));
   IF NOT res?'error' THEN RAISE EXCEPTION 'Incomplete period finalized';END IF;
   FOR i IN 1..cap LOOP
    p:=d->'active'->(i::text)->>0;
    points:=(period*7+i*11)%47;
    line:=(SELECT jsonb_agg(CASE WHEN x=1 THEN points ELSE 0 END) FROM generate_series(1,CASE WHEN sp='NBA' THEN 11 ELSE 20 END) x);
    res:=public.scope_club(sp,tokens[1],'box',code,jsonb_build_object('round',period,'player',p,'line',line));
    IF res?'error' THEN RAISE EXCEPTION '% period % box failed %',sp,period,res->>'error';END IF;
   END LOOP;
   res:=public.scope_club(sp,tokens[1],'finish',code,jsonb_build_object('round',period));
   IF res?'error' OR jsonb_array_length(res#>'{data,past}')<>period+1 OR res#>>'{data,stage}'<>(CASE WHEN period+1=total THEN 'final' ELSE 'season' END) THEN RAISE EXCEPTION '% period % finalization failure %',sp,period,res->>'error';END IF;
   FOR i IN 1..cap LOOP
    p:=d->'active'->(i::text)->>0;
    IF (res->'data'->'past'->period->'stats'->p->>0)::int<>(period*7+i*11)%47 THEN RAISE EXCEPTION 'Finalized score changed or disappeared';END IF;
   END LOOP;
   res:=public.scope_club(sp,tokens[1],'finish',code,jsonb_build_object('round',period));
   IF NOT res?'error' THEN RAISE EXCEPTION 'Duplicate finalization accepted';END IF;
  END LOOP;
  res:=public.scope_club(sp,tokens[4],'view',code,'{}'); d:=res->'data';
  IF d->>'stage'<>'final' OR jsonb_array_length(d->'past')<>total THEN RAISE EXCEPTION 'Final history unavailable to owner';END IF;
  res:=public.scope_club(sp,guest,'view',code,'{}');
  IF (res->>'me')::int<>0 OR res->'data'?'past' OR res->'data'?'picks' THEN RAISE EXCEPTION 'Guest saw private season data';END IF;
  res:=public.scope_club(sp,tokens[2],'renew',code,'{}');
  IF NOT res?'error' THEN RAISE EXCEPTION 'Unauthorized renew';END IF;
  res:=public.scope_club(sp,tokens[1],'renew',code,'{}');
  IF NOT res?'error' THEN RAISE EXCEPTION 'Renewed without keepers';END IF;
  keepers:=ARRAY[]::text[];
  FOR i IN 1..cap LOOP
    p:=d->'picks'->>(i-1); keepers:=array_append(keepers,p);
    res:=public.scope_club(sp,tokens[i],'keep',code,jsonb_build_object('list',jsonb_build_array(p)));
    IF res?'error' THEN RAISE EXCEPTION 'Keeper failure %',res->>'error';END IF;
  END LOOP;
  res:=public.scope_club(sp,tokens[1],'renew',code,'{}');
  IF res?'error' OR res#>>'{data,stage}'<>'draft' OR res#>>'{data,yr}'<>'2' OR jsonb_array_length(res#>'{data,past}')<>0 OR jsonb_array_length(res#>'{data,picks}')<>cap OR ARRAY(SELECT jsonb_array_elements_text(res#>'{data,picks}'))<>keepers THEN RAISE EXCEPTION '% renewal failed: %',sp,res->>'error';END IF;
  res:=public.scope_club(sp,tokens[3],'archive',code,'{}'); archive:=res->'history';
  IF jsonb_array_length(archive)<>1 OR jsonb_array_length(archive->0->'past')<>total OR archive->0->>'stage'<>'final' THEN RAISE EXCEPTION 'Archived season was lost';END IF;
  res:=public.scope_club(sp,guest,'archive',code,'{}');
  IF NOT res?'error' THEN RAISE EXCEPTION 'Guest accessed archive';END IF;
 END LOOP;
 RAISE EXCEPTION USING ERRCODE='Z0001', MESSAGE='Intentional rollback';
 EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
 END;
END
$season$;
SELECT 'PASS: NBA 84 matchups and NFL 18 weeks; season history, scoring, permissions, keeper renewal and archive; rolled back' AS result;