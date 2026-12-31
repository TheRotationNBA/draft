-- Community write hardening. Existing signatures, grants and data are retained.
-- No new tables, tokens, subscriptions or account requirements.
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE OR REPLACE FUNCTION public.scope_arena(token text, kind_id text DEFAULT ''::text, ref_id text DEFAULT ''::text, vote text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare who text;today date:=(now() at time zone 'America/New_York')::date;g rotation_contests.arena_games%rowtype;outp jsonb;
begin
if token is null or token !~ '^[0-9a-f]{64}$' then return '{"error":"Manager ID needed"}';end if;
who:=encode(sha256(convert_to('arena:'||token,'UTF8')),'hex');
if kind_id='pick' then
select * into g from rotation_contests.arena_games where id=ref_id;
if not found or g.tip<=now() or g.phase<>'pre' or vote is null or vote not in(g.a,g.b) then return '{"error":"Pick closed or unknown team"}';end if;
elsif kind_id in ('poll','trade','draft','quiz') then
if ref_id is distinct from today::text or vote is null or vote not in ('0','1','2') then return '{"error":"Refresh for today’s challenge"}';end if;
elsif kind_id is distinct from '' then return '{"error":"Unknown action"}';end if;
if kind_id<>'' then
-- Existing choices stay idempotent. Serialize new choices for this identity.
perform pg_advisory_xact_lock(hashtextextended(who,20261231));
if not exists(select 1 from rotation_contests.arena_choices c where c.gm=who and c.kind=kind_id and c.ref=ref_id) then
 if (select count(*) from (select 1 from rotation_contests.arena_choices c where c.gm=who and c.stamp>now()-interval '60 seconds' limit 60) recent)>=60 then
  return '{"error":"Too many new choices. Please wait a minute before voting again."}';
 end if;
 insert into rotation_contests.arena_choices(gm,kind,ref,choice) values(who,kind_id,ref_id,vote) on conflict do nothing;
end if;
end if;
with games as (select g1.*,c.choice mine from rotation_contests.arena_games g1 left join rotation_contests.arena_choices c on c.ref=g1.id and c.kind='pick' and c.gm=who where tip between now()-interval '30 hours' and now()+interval '7 days'),
results as (select gm,(choice=case when sa>sb then a else b end)::int win,tip from rotation_contests.arena_choices c join rotation_contests.arena_games a1 on c.ref=a1.id where c.kind='pick' and phase='post' and sa<>sb and c.stamp<tip),
ranks as (select gm,left(gm,8) tag,sum(win) w,count(*)-sum(win) l,sum(win) filter(where date_trunc('month',tip at time zone 'America/New_York')=date_trunc('month',today::timestamp)) month_wins from results group by gm),
votes as (select kind,choice,count(*) n,bool_or(gm=who) mine from rotation_contests.arena_choices where ref=today::text and kind<>'pick' group by kind,choice),
days as (select distinct (stamp at time zone 'America/New_York')::date dt from rotation_contests.arena_choices where gm=who)
select jsonb_build_object('date',today,'tag',left(who,8),'games',coalesce((select jsonb_agg(games order by tip) from games),'[]'),'votes',coalesce((select jsonb_agg(votes) from votes),'[]'),'streak',(select count(*) from (select dt,row_number() over(order by dt desc) rn,max(dt) over() latest from days) x where latest>=today-1 and dt=latest-(rn::int-1)),'leaders',coalesce((select jsonb_agg(t) from (select tag,w,l,month_wins from ranks order by w desc,l,tag limit 25)t),'[]'),'me',(select jsonb_build_object('tag',tag,'w',w,'l',l,'month_wins',month_wins) from ranks where gm=who),'star',(select jsonb_build_object('tag',tag,'w',w,'l',l,'month_wins',month_wins) from ranks where month_wins>0 order by month_wins desc,l,tag limit 1)) into outp;
return outp;
end $function$;

CREATE OR REPLACE FUNCTION public.scope_fans(token text, league text, op text DEFAULT 'list'::text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare who text; typ text:=payload->>'kind'; rows1 jsonb:=payload->'items'; r jsonb; k text; a text; b text; ref uuid; outp jsonb;
begin
if coalesce(token,'')!~'^[a-f0-9]{64}$' or coalesce(league,'') not in ('NBA','NFL','ALL') then return '{"error":"Check your manager session."}';end if;
who:=encode(sha256(convert_to('fan-card:'||token,'UTF8')),'hex');
if op='post' then
 if league='ALL' or coalesce(typ,'') not in ('Draft','Trade','Sandbox') or jsonb_typeof(rows1) is distinct from 'array' or length(rows1::text)>4500 then return '{"error":"Choose a completed simulation."}';end if;
 if jsonb_array_length(rows1) not between (case when typ='Draft' then 1 else 2 end) and 40 then return '{"error":"Share between one and 40 picks or a multi-asset trade."}';end if;
 for r in select value from jsonb_array_elements(rows1) loop
 if jsonb_typeof(r) is distinct from 'array' then return '{"error":"Invalid selection."}';end if;
 if jsonb_array_length(r)<>3 or exists(select from jsonb_array_elements(r) z where jsonb_typeof(z)<>'string') then return '{"error":"Invalid selection."}';end if;
 k:=r->>0;a:=r->>1;b:=r->>2;
 if not exists(select from rotation_contests.grade_names where sport=league and kind='team' and item=k) then return '{"error":"Unknown team."}';end if;
 if typ='Draft' then
 if a!~'^[1-9][0-9]{0,2}$' or not exists(select from rotation_contests.grade_names where sport=league and kind='draft' and item=b) then return '{"error":"Use a listed 2027 prospect. Custom names stay private."}';end if;
 else
 if a=k or not exists(select from rotation_contests.grade_names where sport=league and kind='team' and item=a) or (b!~'^(#[1-9][0-9]{0,2}|20[2-3][0-9] R[1-7] [A-Z]{2,3})$' and not exists(select from rotation_contests.grade_names where sport=league and kind='pro' and item=b)) then return '{"error":"Only listed players and picks can be shared."}';end if;
 end if;
 end loop;
 if (select count(distinct v->>2) from jsonb_array_elements(rows1) v)<>jsonb_array_length(rows1) then return '{"error":"Duplicate assets."}';end if;
 perform pg_advisory_xact_lock(hashtext(who));
 if (select count(*) from rotation_contests.fan_cards where manager=who and stamp>now()-interval '24 hours')>=6 then return '{"error":"Six posts per manager per day."}';end if;
 if exists(select from rotation_contests.fan_cards where manager=who and not removed and items=rows1 and sport=league and stamp>now()-interval '7 days') then return '{"error":"Already on the board."}';end if;
 insert into rotation_contests.fan_cards(manager,sport,kind,items) values(who,league,typ,rows1);
elsif op in ('grade','remove') then
 if coalesce(payload->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return '{"error":"Invalid card ID."}';end if;
 ref:=(payload->>'id')::uuid;
 if op='remove' then
 update rotation_contests.fan_cards set removed=true,items='[]' where id=ref and manager=who and not removed;
 if not found then return '{"error":"Only the author can remove a post."}';end if;
 else
 if coalesce(payload->>'mark','')!~'^[1-5]$' or not exists(select from rotation_contests.fan_cards where id=ref and manager<>who and not removed and stamp>now()-interval '7 days') then return '{"error":"Grade another manager’s active post."}';end if;
 insert into rotation_contests.fan_marks as m values(ref,who,(payload->>'mark')::int) on conflict(card,manager) do update set mark=excluded.mark where m.mark is distinct from excluded.mark;
 end if;
elsif op is distinct from 'list' then return '{"error":"Unknown action."}';end if;
with recent as (select * from rotation_contests.fan_cards where not removed and stamp>now()-interval '7 days' and (sport=league or league='ALL') order by stamp desc limit 30)
select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'kind',c.kind,'sport',c.sport,'items',c.items,'stamp',c.stamp,'own',c.manager=who,'n',t.n,'average',t.avg,'mine',t.mine) order by c.stamp desc),'[]') into outp from recent c cross join lateral(select count(*) n,round(avg(mark),1) avg,max(mark) filter(where manager=who) mine from rotation_contests.fan_marks where card=c.id)t;
return jsonb_build_object('cards',outp);
end $function$;

CREATE OR REPLACE FUNCTION public.scope_week(league_id text, ticket text, lineup text, invite text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb; w date:=date_trunc('week',now() at time zone 'America/New_York')::date; k text;
begin
if league_id is null or league_id not in ('NBA','NFL') then raise exception 'Bad league';end if;
if ticket is null or ticket !~ '^[a-f0-9]{64}$' or lineup is null or lineup !~ '^[012]{5}$' or invite is null or invite !~ '^([A-F0-9]{12})?$' then raise exception 'Entry';end if;
-- Same transaction lock as rotation_contest: check capacity before leaderboard writes.
k:=upper(left(encode(sha256(convert_to(ticket,'UTF8')),'hex'),8));
perform pg_advisory_xact_lock(5218921);
if invite<>'' and (select count(*) from rotation_contests.rounds where sport=league_id and week=w and room=invite and gm<>k)>=2 then return '{"error":"This matchup is full."}';end if;
r:=public.rotation_contest(league_id,ticket,lineup);
insert into rotation_contests.rounds as q values(league_id,w,invite,k,(r->>'points')::int) on conflict(sport,week,room,gm) do update set pts=greatest(q.pts,excluded.pts) where q.pts is null or excluded.pts>q.pts;
return r||jsonb_build_object('week',w,'leaders',(select jsonb_agg(jsonb_build_array(gm,pts) order by pts desc,gm) from (select gm,pts from rotation_contests.rounds where sport=league_id and week=w and room=invite order by pts desc,gm limit 25) a));
end $function$;
COMMIT;

