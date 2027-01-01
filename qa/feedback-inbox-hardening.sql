-- STAGED ONLY: exact existing function body, only submit_inbox branch changed.
-- Compare current production definition against rollback before any separately approved apply.
begin;
CREATE OR REPLACE FUNCTION public.scope_playbook_v1(op text, actor_key text, p jsonb DEFAULT '{}'::jsonb, staff_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 d date:=(now() at time zone 'America/New_York')::date; w date:=date_trunc('week',d)::date;
 cardrow record; out jsonb; choices jsonb; valid_kind text; who text; a0 text; b0 text; person text;
 n int; k int; k2 int; k3 int; card_id bigint; s text; ch text; h text; cl timestamptz; res jsonb; is_staff bool:=false; bracket jsonb:='[]'; participants text[]; nxt text[]; x text; y text; winner text; a_score int; b_score int; stage int; i int; gday date; now_round date; finished bool; 
 begin
 if actor_key is null or actor_key !~ '^[0-9a-f]{64}$' then raise exception 'Invalid browser code';end if;
 if staff_id is not null then select exists(select 1 from public.scope_staff where member=staff_id and enabled and level='admin') into is_staff; end if;
 if left(op,6)='admin_' and not is_staff then raise exception 'Staff only';end if;
 if op='home' then
 select jsonb_build_object('profile',(select jsonb_build_object('alias',alias,'visible',visible,'nba',nba,'nfl',nfl,'code',left(actor,12),'referrals',(select count(*) from scope_playbook.profiles r where r.inviter=actor_key)) from scope_playbook.profiles where actor=actor_key),
 'code',left(actor_key,12),'score',(select coalesce(sum(score),0) from scope_comp.results where actor=actor_key),'weekly',(select coalesce(sum(score),0) from scope_comp.results where actor=actor_key and day>=w),'entries',(select count(*) from scope_comp.results where actor=actor_key),
 'cards',(select coalesce(jsonb_agg(z ORDER BY (z->>'featured')::bool desc,(z->>'id')::bigint desc),'[]') from (select jsonb_build_object('id',c.id,'kind',c.kind,'title',c.title,'body',c.body,'choices',c.choices,'closed',c.closes<=now(),'closes',c.closes,'resolved',c.resolved,'source',c.source,'link',c.link,'featured',c.featured,'season',c.season,'vote',(select choice from scope_playbook.votes where actor=actor_key and card=c.id),'counts',coalesce((select jsonb_object_agg(choice,num) from (select choice,count(*) num from scope_playbook.votes where card=c.id group by choice) vc),'{}'::jsonb)) z from scope_playbook.cards c where not c.hidden order by c.featured desc,c.id desc limit 100) j),
 'referralRanks',(select coalesce(jsonb_agg(z),'[]') from (select jsonb_build_object('alias',pr.alias,'code',left(pr.actor,12),'referrals',count(r.actor)) z from scope_playbook.profiles pr join scope_playbook.profiles r on r.inviter=pr.actor where pr.visible group by pr.actor,pr.alias order by count(r.actor) desc,pr.alias limit 25) z),
 'monthPoints',(select coalesce(sum(score),0) from scope_comp.results where actor=actor_key and day>=date_trunc('month',d)::date),'nickReceipts',(select coalesce(jsonb_agg(jsonb_build_object('title',title,'body',body,'sport',sport,'closes',closes,'outcome',outcome) order by id desc),'[]') from (select * from scope_comp.takes where outcome is not null order by id desc limit 50) nr),'predictions',(select coalesce(sum(case when c.resolved @> jsonb_build_array(v.choice) then 100 else 0 end),0) from scope_playbook.votes v join scope_playbook.cards c on c.id=v.card where v.actor=actor_key and c.kind='Prediction' and c.resolved is not null)) into out;return out;
 elsif op='save_profile' then
 s:=trim(p->>'alias');if s is null or s !~ '^[A-Za-z0-9][A-Za-z0-9 _.-]{1,31}$' then raise exception 'Use a 2–32 character nickname (letters, digits, spaces, punctuation).';end if;
 if coalesce(p->>'nba','')<>'' and p->>'nba' not in('ATL','BOS','BKN','CHA','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MEM','MIA','MIL','MIN','NOP','NYK','OKC','ORL','PHI','PHX','POR','SAC','SAS','TOR','UTA','WAS') then raise exception 'Invalid team';end if;
 if coalesce(p->>'nfl','')<>'' and p->>'nfl' not in('ARI','ATL','BAL','BUF','CAR','CHI','CIN','CLE','DAL','DEN','DET','GB','HOU','IND','JAX','KC','LAC','LAR','LV','MIA','MIN','NE','NO','NYG','NYJ','PHI','PIT','SEA','SF','TB','TEN','WSH') then raise exception 'Invalid team';end if;
 select actor into who from scope_playbook.profiles where visible and left(actor,12)=p->>'referral' and actor<>actor_key;
 insert into scope_playbook.profiles(actor,alias,visible,nba,nfl,inviter) values(actor_key,s,coalesce(p->>'visible','false')='true',coalesce(p->>'nba',''),coalesce(p->>'nfl',''),who)
 on conflict(actor) do update set alias=excluded.alias,visible=excluded.visible,nba=excluded.nba,nfl=excluded.nfl;
 return jsonb_build_object('ok',true,'code',left(actor_key,12));
 elsif op='directory' then
 return (select jsonb_build_object('players',coalesce((select jsonb_agg(z) from (select jsonb_build_object('alias',pr.alias,'code',left(pr.actor,12),'nba',pr.nba,'nfl',pr.nfl,'points',coalesce(sum(r.score),0),'entries',count(r.day)) z from scope_playbook.profiles pr left join scope_comp.results r on r.actor=pr.actor where pr.visible group by pr.actor,pr.alias,pr.nba,pr.nfl order by sum(r.score) desc nulls last,pr.alias limit 100) v),'[]'), 'friends',coalesce((select jsonb_agg(jsonb_build_object('alias',pr.alias,'code',left(pr.actor,12),'accepted',f.accepted,'incoming',f.requester<>actor_key)) from scope_playbook.friends f join scope_playbook.profiles pr on pr.actor=case when f.a=actor_key then f.b else f.a end where actor_key in(f.a,f.b) and pr.visible),'[]')));
 elsif op in('friend_request','friend_accept','friend_remove') then
 if not exists(select 1 from scope_playbook.profiles where actor=actor_key and visible) then raise exception 'Create a public profile first';end if;
 select actor into who from scope_playbook.profiles where visible and left(actor,12)=p->>'code' and actor<>actor_key;if who is null then raise exception 'Public GM code not found';end if;
 a0:=least(actor_key,who);b0:=greatest(actor_key,who);
 if op='friend_request' then
 if (select count(*) from scope_playbook.friends where actor_key in(a,b))>=50 then raise exception 'Friend limit reached';end if;
 insert into scope_playbook.friends(a,b,requester) values(a0,b0,actor_key) on conflict do nothing;
 elsif op='friend_accept' then update scope_playbook.friends set accepted=true where a=a0 and b=b0 and requester<>actor_key;
 else delete from scope_playbook.friends where a=a0 and b=b0;end if;
 return jsonb_build_object('ok',true);
 elsif op='vote' then
 if (p->>'id')!~'^[0-9]+$' or (p->>'choice')!~'^[0-9]+$' then raise exception 'Invalid vote';end if;
 card_id:=(p->>'id')::bigint;k:=(p->>'choice')::int;select * into cardrow from scope_playbook.cards where id=card_id and not hidden for update;
 if not found or cardrow.closes<=now() or cardrow.resolved is not null or k<0 or k>=jsonb_array_length(cardrow.choices) then raise exception 'Voting closed or invalid';end if;
 if cardrow.kind='Survivor' then
 perform pg_advisory_xact_lock(hashtextextended(actor_key||'survivor',0));
 ch:=cardrow.choices->>k;
 if exists(select 1 from scope_playbook.cards z where z.kind='Survivor' and not z.hidden and z.season=cardrow.season and z.closes<cardrow.closes and (z.resolved is null or not exists(select 1 from scope_playbook.votes v where v.actor=actor_key and v.card=z.id and z.resolved @> jsonb_build_array(v.choice)))) then raise exception 'Survivor requires prior winning rounds';end if;
 if exists(select 1 from scope_playbook.votes v join scope_playbook.cards z on z.id=v.card where v.actor=actor_key and z.kind='Survivor' and z.season=cardrow.season and ((z.choices->>v.choice)=ch or (z.resolved is not null and not z.resolved @> jsonb_build_array(v.choice)))) then raise exception 'Survivor team already used or run eliminated';end if;
 end if;
 insert into scope_playbook.votes(actor,card,choice) values(actor_key,card_id,k) on conflict do nothing;
 return jsonb_build_object('ok',true);
 elsif op='sbc' then
 s:=p->>'topic';if s is null or s not in ('nba-legends','nba-guards','nba-centers','nfl-qbs','nfl-rbs','nfl-wrs') then raise exception 'Invalid matchup';end if;
 if (p->>'start')!~'^[0-2]$' or (p->>'bench')!~'^[0-2]$' or (p->>'cut')!~'^[0-2]$' then raise exception 'Invalid choices';end if;
 k:=(p->>'start')::int;k2:=(p->>'bench')::int;k3:=(p->>'cut')::int;if k=k2 or k=k3 or k2=k3 then raise exception 'Choose each player once';end if;
 insert into scope_playbook.sbcs values(actor_key,s,k,k2,k3) on conflict do nothing;return jsonb_build_object('ok',true);
 elsif op='sbc_results' then
 s:=p->>'topic';return jsonb_build_object('mine',(select jsonb_build_array(start_choice,bench_choice,cut_choice) from scope_playbook.sbcs where actor=actor_key and topic=s),'total',(select count(*) from scope_playbook.sbcs where topic=s),'starts',(select coalesce(jsonb_object_agg(start_choice,qty),'{}') from (select start_choice,count(*) qty from scope_playbook.sbcs where topic=s group by 1) a),'benches',(select coalesce(jsonb_object_agg(bench_choice,qty),'{}') from (select bench_choice,count(*) qty from scope_playbook.sbcs where topic=s group by 1) a),'cuts',(select coalesce(jsonb_object_agg(cut_choice,qty),'{}') from (select cut_choice,count(*) qty from scope_playbook.sbcs where topic=s group by 1) a));
 elsif op='submit_inbox' then
 if jsonb_typeof(p) is distinct from 'object' then raise exception 'Check your submission';end if;
 if not(p ?& array['kind','title','body','consent']) or (p-array['kind','title','body','consent'])<>'{}'::jsonb or jsonb_typeof(p->'kind') is distinct from 'string' or jsonb_typeof(p->'title') is distinct from 'string' or jsonb_typeof(p->'body') is distinct from 'string' or jsonb_typeof(p->'consent') is distinct from 'boolean' then raise exception 'Check your submission';end if;
 valid_kind:=p->>'kind';s:=trim(p->>'title');ch:=trim(p->>'body');
 if valid_kind not in('Ask Nick','Reader Mailbag','Feedback','Bug report') or length(s) not between 3 and 120 or length(ch) not between 3 and 1800 then raise exception 'Check your submission';end if;
 -- Feedback is always private; no contact data, raw credentials or query-bearing links.
 if valid_kind in ('Feedback','Bug report') and (s||E'\n'||ch) ~* '([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|(HQ-|UN-)[a-z0-9_-]{20,}|[0-9a-f]{48,}|eyJ[a-z0-9_-]{10,}\.[a-z0-9_-]{10,}\.|(password|passphrase|recovery code|private code|access[_ -]?token|refresh[_ -]?token|api[_ -]?key|secret)[[:space:]]*[:=][[:space:]]*[^[:space:]]+|https?://[^[:space:]<>]*[?#][^[:space:]<>]*|https?://[^[:space:]<>]*@|mailto:|[0-9]{3}[ .-][0-9]{3}[ .-][0-9]{4}|\([0-9]{3}\)[ .-]?[0-9]{3}[ .-][0-9]{4}|\m[0-9]{10,15}\M)' then raise exception 'Check your submission';end if;
 perform pg_advisory_xact_lock(hashtextextended('playbook-inbox:'||actor_key,0));
 if (select count(*) from scope_playbook.inbox where actor=actor_key and created>=now()-interval '24 hours')>=5 then raise exception 'Daily submission limit';end if;
 insert into scope_playbook.inbox(actor,kind,title,body,consent) values(actor_key,valid_kind,s,ch,case when valid_kind in ('Feedback','Bug report') then false else p->>'consent'='true' end);return jsonb_build_object('ok',true);
 elsif op='my_inbox' then
 return (select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'title',title,'status',status,'reply',reply,'created',created) order by id desc),'[]') from (select * from scope_playbook.inbox where actor=actor_key order by id desc limit 20) r);
 elsif op='rate' then
 s:=trim(p->>'film');if not exists(select 1 from scope_playbook.films where title=s) or (p->>'stars')!~'^[1-5]$' then raise exception 'Invalid rating';end if;
 if (select count(*) from scope_playbook.movie_ratings where actor=actor_key)>=250 and not exists(select 1 from scope_playbook.movie_ratings where actor=actor_key and film=s) then raise exception 'Rating limit reached';end if;
 insert into scope_playbook.movie_ratings values(actor_key,s,(p->>'stars')::int) on conflict(actor,film) do update set stars=excluded.stars;
 return jsonb_build_object('ok',true);
 elsif op='ratings' then
 return (select jsonb_build_object('community',coalesce((select jsonb_agg(z) from (select jsonb_build_object('film',film,'stars',round(avg(stars),1),'count',count(*)) z from scope_playbook.movie_ratings group by film order by avg(stars) desc,count(*) desc limit 250) r0),'[]'),'mine',coalesce((select jsonb_object_agg(film,stars) from scope_playbook.movie_ratings where actor=actor_key),'{}')));
 elsif op='tourney_join' then
 if not exists(select 1 from scope_playbook.profiles where actor=actor_key and visible) then raise exception 'Create a public profile first';end if;
 if d>=w+4 then raise exception 'Registration closed Friday Eastern';end if;
 perform pg_advisory_xact_lock(hashtextextended('playbook-tourney'||w::text,0));
 if (select count(*) from scope_playbook.tourney where week=w)>=8 and not exists(select 1 from scope_playbook.tourney where week=w and actor=actor_key) then raise exception 'This week’s eight spots are full';end if;
 insert into scope_playbook.tourney values(w,actor_key,now()) on conflict do nothing;return jsonb_build_object('ok',true);
 elsif op='tourney' then
 -- Compact weekly 8-slot bracket, Friday through Sunday; score exactly from existing ranked challenge dates.
 if p->>'week'='previous' then w:=w-7;end if;
 select array_agg(t.actor order by t.created,t.actor) into participants from scope_playbook.tourney t where t.week=w;
 participants:=coalesce(participants,array[]::text[]);n:=coalesce(array_length(participants,1),0);
 if n<2 or d<w+4 then return jsonb_build_object('week',w,'registered',n,'joined',actor_key=any(participants),'registration',d<w+4,'matches','[]'::jsonb,'winner',null);end if;
 while cardinality(participants)<8 loop participants:=array_append(participants,null);end loop;
 -- Seed 1 versus 8, 4 versus 5, 2 versus 7, 3 versus 6.
 participants:=array[participants[1],participants[8],participants[4],participants[5],participants[2],participants[7],participants[3],participants[6]];
 finished:=false;for stage in 1..3 loop
 gday:=w+3+stage;nxt:=array[]::text[];
 for i in 1..cardinality(participants) by 2 loop
 x:=participants[i];y:=participants[i+1];winner:=null;a_score:=null;b_score:=null;
 select score into a_score from scope_comp.results where actor=x and day=gday;
 select score into b_score from scope_comp.results where actor=y and day=gday;
 if x is null then winner:=y;elsif y is null then winner:=x;
 elsif d>gday or (a_score is not null and b_score is not null) then
 if coalesce(a_score,-1)>coalesce(b_score,-1) then winner:=x;elsif coalesce(b_score,-1)>coalesce(a_score,-1) then winner:=y;elsif a_score is not null then
 select case when (select created from scope_comp.results where actor=x and day=gday)<=(select created from scope_comp.results where actor=y and day=gday) then x else y end into winner;end if;end if;
 bracket:=bracket||jsonb_build_array(jsonb_build_object('round',stage,'date',gday,'a',case when x is null then 'BYE' else coalesce((select alias from scope_playbook.profiles where actor=x and visible),'Private GM') end,'b',case when y is null then 'BYE' else coalesce((select alias from scope_playbook.profiles where actor=y and visible),'Private GM') end,'a_score',a_score,'b_score',b_score,'winner',case when winner is null then null else coalesce((select alias from scope_playbook.profiles where actor=winner and visible),'Private GM') end));
 nxt:=array_append(nxt,winner);
 end loop;
 if d<=gday and exists(select 1 from jsonb_array_elements(bracket) j where (j->>'round')::int=stage and j->>'a'<>'BYE' and j->>'b'<>'BYE' and j->>'winner' is null) then exit;end if;
 participants:=nxt;if stage=3 then finished:=true;end if;
 end loop;
 return jsonb_build_object('week',w,'registered',n,'joined',exists(select 1 from scope_playbook.tourney where actor=actor_key and week=w),'registration',false,'matches',bracket,'winner',case when finished and cardinality(nxt)=1 and nxt[1] is not null then coalesce((select alias from scope_playbook.profiles where actor=nxt[1] and visible),'Private GM') else null end);
 elsif op='admin_list' then
 return jsonb_build_object('cards',(select coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object('votes',(select count(*) from scope_playbook.votes where card=c.id)) order by c.id desc),'[]') from (select * from scope_playbook.cards order by id desc limit 100)c),'inbox',(select coalesce(jsonb_agg(to_jsonb(ib)-'actor' order by ib.id desc),'[]') from (select * from scope_playbook.inbox order by id desc limit 100)ib),'profiles',(select count(*) from scope_playbook.profiles),'publicProfiles',(select count(*) from scope_playbook.profiles where visible),'votes',(select count(*) from scope_playbook.votes),'ratings',(select count(*) from scope_playbook.movie_ratings),'referrals',(select count(*) from scope_playbook.profiles where inviter is not null));
 elsif op='admin_card' then
 valid_kind:=p->>'kind';s:=trim(p->>'title');ch:=trim(p->>'body');choices:=p->'choices';cl:=(p->>'closes')::timestamptz;
 if length(s) not between 3 and 160 or length(ch)>2000 or jsonb_typeof(choices)!='array' or jsonb_array_length(choices)>32 or cl<=now() or (coalesce(p->>'link','')!~'^(https://[^[:space:]]+|)$' or length(coalesce(p->>'link',''))>508) then raise exception 'Check title, choices, link and future closing date';end if;
 if valid_kind in ('Agree/Disagree','Prediction','Awards','Movie Bracket','Player of Week','Survivor','Trivia Vote') and jsonb_array_length(choices)<2 then raise exception 'Enter at least two choices';end if;
 if exists(select 1 from jsonb_array_elements_text(choices) opt(v) where length(opt.v) not between 1 and 100) or (select count(distinct opt.v) from jsonb_array_elements_text(choices) opt(v))<>jsonb_array_length(choices) then raise exception 'Choices must be unique and short';end if;
 if valid_kind='Survivor' and length(trim(coalesce(p->>'season','')))<1 then raise exception 'Survivor requires a season identifier';end if;
 insert into scope_playbook.cards(kind,title,body,choices,closes,link,season,featured) values(valid_kind,s,ch,choices,cl,nullif(p->>'link',''),left(coalesce(p->>'season',''),60),coalesce(p->>'featured','false')='true') returning id into card_id;return jsonb_build_object('id',card_id);
 elsif op='admin_resolve' then
 card_id:=(p->>'id')::bigint;res:=p->'resolved';select * into cardrow from scope_playbook.cards where id=card_id for update;
 if not found or cardrow.closes>now() or cardrow.resolved is not null or jsonb_typeof(res)!='array' or jsonb_array_length(res)<1 or exists(select 1 from jsonb_array_elements_text(res) opt(v) where opt.v!~'^[0-9]+$' or opt.v::int>=jsonb_array_length(cardrow.choices)) or (coalesce(p->>'source','')!~'^https://[^[:space:]]+$' or length(coalesce(p->>'source',''))>508) then raise exception 'Close first and enter outcome choices and a reliable source';end if;
 update scope_playbook.cards set resolved=res,source=p->>'source' where id=card_id;return jsonb_build_object('ok',true);
 elsif op='admin_hide' then
 update scope_playbook.cards set hidden=coalesce(p->>'hidden','true')='true' where id=(p->>'id')::bigint;return jsonb_build_object('ok',true);
 elsif op='admin_inbox' then
 update scope_playbook.inbox set status=p->>'status',reply=left(p->>'reply',1600) where id=(p->>'id')::bigint;return jsonb_build_object('ok',true);
 else raise exception 'Unknown action';end if;
end$function$
;
revoke all on function public.scope_playbook_v1(text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.scope_playbook_v1(text,text,jsonb,uuid) to service_role;
commit;
