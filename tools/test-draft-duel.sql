-- Test real private room API with two independent random managers.
DO $duel$
DECLARE sp text; tokens text[]; guest text; code text; v jsonb; d jsonb; rules jsonb; cfg jsonb; i int; who int; target_pos text; pl text; expected int; actual int; slots text[];
BEGIN
 BEGIN
 FOREACH sp IN ARRAY ARRAY['NBA','NFL'] LOOP
  tokens:=ARRAY(SELECT replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','') FROM generate_series(1,2));
  guest:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  cfg:=jsonb_build_object('duel','yes','trades','Off','deadline',0,'duration',1,'hours',24,'clock',0,'days',CASE WHEN sp='NBA' THEN 1 ELSE 7 END,'starters',5,'rounds',5,'format','Classic','budget',0,'faab',0,'keep',0,'opponents',1,'slots','[]'::jsonb,'automatic','no','playoffs','no','qbMode','Individual');
  rules:=jsonb_build_object('mode','Points','stack',false,'weights',(SELECT jsonb_agg(CASE WHEN x.idx=1 THEN 1 ELSE 0 END) FROM generate_series(1,CASE WHEN sp='NBA' THEN 16 ELSE 23 END) x(idx)),'thresholds','[300,100,100]'::jsonb,'custom','[]'::jsonb,'tiers','[]'::jsonb,'config',cfg);
  IF sp='NBA' THEN
   v:=public.scope_club(sp,tokens[1],'new','',jsonb_build_object('cap',2,'name','QA One','title','Private QA duel','rules',rules#-'{config,duel}'));
   IF NOT v?'error' THEN RAISE EXCEPTION 'Normal 2-team NBA league incorrectly accepted';END IF;
  END IF;
  v:=public.scope_club(sp,tokens[1],'new','',jsonb_build_object('cap',2,'name','QA One','title','Private QA duel','rules',rules));
  IF v?'error' THEN RAISE EXCEPTION '% duel creation: %',sp,v->>'error';END IF;
  code:=v#>>'{data,room}';
  v:=public.scope_club(sp,tokens[2],'join',code,'{"name":"QA Two"}');
  IF (v->>'me')::int<>2 THEN RAISE EXCEPTION 'Join failed';END IF;
  v:=public.scope_club(sp,tokens[1],'rules',code,jsonb_build_object('rules',rules#-'{config,duel}'));
  IF NOT v?'error' THEN RAISE EXCEPTION 'Duel rules changed';END IF;
  v:=public.scope_club(sp,tokens[2],'draft',code,'{}');IF NOT v?'error' THEN RAISE EXCEPTION 'Guest started duel';END IF;
  v:=public.scope_club(sp,tokens[1],'draft',code,'{}');IF v#>>'{data,stage}'<>'draft' THEN RAISE EXCEPTION 'Draft start failed';END IF;
  slots:=CASE WHEN sp='NBA' THEN ARRAY['C','PG','SG','SF','PF'] ELSE ARRAY['QB','RB','WR','WR','TE'] END;
  FOR i IN 0..9 LOOP
   d:=v->'data';who:=rotation_contests.owner_at(i,2);target_pos:=slots[i/2+1];
   SELECT player INTO pl FROM rotation_contests.pool WHERE sport=sp AND primary_pos=target_pos AND club IS NOT NULL AND player NOT LIKE '% QBs' AND NOT(d->'picks'?player) ORDER BY price DESC,player LIMIT 1;
   IF i=0 THEN
    v:=public.scope_club(sp,tokens[2],'pick',code,jsonb_build_object('turn',i,'player',pl));IF NOT v?'error' THEN RAISE EXCEPTION 'Wrong turn accepted';END IF;
   END IF;
   IF i=4 THEN
    SELECT player INTO pl FROM rotation_contests.pool WHERE sport=sp AND primary_pos=slots[1] AND club IS NOT NULL AND player NOT LIKE '% QBs' AND NOT(d->'picks'?player) ORDER BY player LIMIT 1;
    v:=public.scope_club(sp,tokens[who],'pick',code,jsonb_build_object('turn',i,'player',pl));IF NOT v?'error' THEN RAISE EXCEPTION 'Overfilled position accepted';END IF;
    SELECT player INTO pl FROM rotation_contests.pool WHERE sport=sp AND primary_pos=target_pos AND club IS NOT NULL AND player NOT LIKE '% QBs' AND NOT(d->'picks'?player) ORDER BY price DESC,player LIMIT 1;
   END IF;
   v:=public.scope_club(sp,tokens[who],'pick',code,jsonb_build_object('turn',i,'player',pl));
   IF v?'error' THEN RAISE EXCEPTION '% pick % failed: %',sp,i,v->>'error';END IF;
  END LOOP;
  d:=v->'data';IF d->>'stage'<>'ready' OR jsonb_array_length(d->'picks')<>10 THEN RAISE EXCEPTION 'Duel incomplete';END IF;
  FOR who IN 1..2 LOOP
   SELECT sum((d->'duelValues'->>p)::int) INTO expected FROM jsonb_array_elements_text(d->'picks') WITH ORDINALITY z(p,j) WHERE rotation_contests.owner_at(j::int-1,2)=who;
   actual:=(d->'duelPoints'->>who::text)::int;
   IF actual IS DISTINCT FROM expected THEN RAISE EXCEPTION 'Incorrect frozen draft score';END IF;
  END LOOP;
  v:=public.scope_club(sp,tokens[2],'view',code,'{}');IF v#>'{data,duelPoints}' IS DISTINCT FROM d->'duelPoints' THEN RAISE EXCEPTION 'Managers received different scores';END IF;
  v:=public.scope_club(sp,guest,'view',code,'{}');IF v->'data'?'picks' OR v->'data'?'duelPoints' THEN RAISE EXCEPTION 'Private draft leaked';END IF;
  v:=public.scope_club(sp,tokens[1],'start',code,jsonb_build_object('lock',now()+interval '1 hour'));IF NOT v?'error' THEN RAISE EXCEPTION 'Duel started fantasy season';END IF;
 END LOOP;
 RAISE EXCEPTION USING ERRCODE='Z0002', MESSAGE='Rollback test rooms';
 EXCEPTION WHEN SQLSTATE 'Z0002' THEN NULL;
 END;
END
$duel$;
SELECT 'PASS NBA/NFL 1v1, fixed rosters, server-verified snake picks, frozen scores, guest privacy and draft-only rules; test rooms rolled back' AS result;
