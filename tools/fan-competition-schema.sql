-- STAGED ONLY. Depends on the separate invite-only account migration.
-- No production apply, no synthetic seeds. Review on isolated Supabase before activation.
begin;
create schema scope_fan_private;
revoke all on schema scope_fan_private from public, anon, authenticated, service_role;
grant usage on schema scope_fan_private to anon,authenticated,service_role;
create table scope_fan_private.participants(
 user_id uuid primary key references auth.users(id) on delete cascade,
 code uuid not null unique default gen_random_uuid()
);
create table scope_fan_private.gm_entries(
 user_id uuid not null references scope_fan_private.participants(user_id) on delete cascade,
 day date not null, sport text not null check(sport in ('NBA','NFL')),
 ids jsonb not null, score int not null check(score between 0 and 100),
 created timestamptz not null default clock_timestamp(),primary key(user_id,day,sport)
);
create index fan_gm_rank on scope_fan_private.gm_entries(day,sport,score desc);
create table scope_fan_private.games(
 sport text not null check(sport in ('NBA','NFL')), event_id text not null check(event_id ~ '^[0-9]{1,16}$'),
 starts timestamptz not null, home_id text not null, away_id text not null, home_name text not null, away_name text not null,
 state text not null check(state in ('pre','in','final','void')),
 home_score int, away_score int,winner text,source_url text not null, observed timestamptz not null,
 primary key(sport,event_id),check(home_id<>away_id),check(winner is null or winner in(home_id,away_id)),
 check(state<>'final' or (home_score between 0 and 999 and away_score between 0 and 999 and
 ((home_score>away_score and winner=home_id) or (away_score>home_score and winner=away_id) or (sport='NFL' and home_score=away_score and winner is null))))
);
create index fan_game_start on scope_fan_private.games(sport,starts);
create table scope_fan_private.predictions(
 user_id uuid not null references scope_fan_private.participants(user_id) on delete cascade,
 sport text not null,event_id text not null,team_id text not null, created timestamptz not null default clock_timestamp(),
 primary key(user_id,sport,event_id),foreign key(sport,event_id) references scope_fan_private.games(sport,event_id)
);
create index fan_prediction_game on scope_fan_private.predictions(sport,event_id);
create table scope_fan_private.polls(
 id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 4 and 160),
 choices jsonb not null, published timestamptz not null default clock_timestamp(), closes timestamptz not null,
 check(closes>published)
);
create table scope_fan_private.votes(
 user_id uuid not null references auth.users(id) on delete cascade, poll_id uuid not null references scope_fan_private.polls(id),
 choice int not null check(choice between 0 and 7), created timestamptz not null default clock_timestamp(),primary key(user_id,poll_id)
);
create index fan_votes_poll on scope_fan_private.votes(poll_id,choice);
do $$declare t text;begin foreach t in array array['participants','gm_entries','games','predictions','polls','votes'] loop
 execute format('alter table scope_fan_private.%I enable row level security',t);
 execute format('revoke all on table scope_fan_private.%I from public, anon, authenticated,service_role',t);
end loop;end$$;
-- Exact v1 GM Lab seed/roll arithmetic (ASCII date/sport, unsigned 32-bit).
create function scope_fan_private.gm_values(d date,s text) returns jsonb language plpgsql immutable set search_path='' as $$
declare x bigint:=2166136261; m constant bigint:=4294967296; seed text:='FullScopeGM-v1:'||d::text||':'||s;
 i int; j int; g int; k int; w int; f int; budget int; opts jsonb:='[]'; groupopts jsonb; price int; nowv int; fut int;
begin
 if s not in ('NBA','NFL') or d is null then raise exception 'Invalid challenge';end if;
 -- ISO input independent of session DateStyle.
 seed:='FullScopeGM-v1:'||to_char(d,'YYYY-MM-DD')||':'||s;
 for i in 1..length(seed) loop x:=((x # ascii(substr(seed,i,1))::bigint)*16777619)%m;end loop;
 x:=(x*1664525+1013904223)%m;w:=1+(x*3/m)::int;f:=4-w;
 x:=(x*1664525+1013904223)%m;budget:=15+(x*5/m)::int;
 for g in 0..2 loop groupopts:='[]';for j in 0..2 loop
  x:=(x*1664525+1013904223)%m;price:=(array[7,5,3])[j+1]+(x*2/m)::int;
  x:=(x*1664525+1013904223)%m;nowv:=(array[9,6,3])[j+1]+(x*3/m)::int;
  x:=(x*1664525+1013904223)%m;fut:=(array[4,7,9])[j+1]+(x*3/m)::int;
  groupopts:=groupopts||jsonb_build_array(jsonb_build_object('id',g||'-'||j,'price',price,'now',nowv,'future',fut));
 end loop;opts:=opts||jsonb_build_array(groupopts);end loop;
 return jsonb_build_object('budget',budget,'win',w,'future',f,'groups',opts);
end$$;
create function scope_fan_private.gm_score(d date,s text,ids jsonb) returns int language plpgsql immutable set search_path='' as $$
declare c jsonb; best int:=0; chosen int:=0; w int; f int; budget int; a jsonb;b jsonb;z jsonb; x jsonb; i int; cost int:=0; v int;
begin
 if jsonb_typeof(ids) is distinct from 'array' or jsonb_array_length(ids)<>3 then raise exception 'Invalid choices';end if;
 c:=scope_fan_private.gm_values(d,s);w:=(c->>'win')::int;f:=(c->>'future')::int;budget:=(c->>'budget')::int;
 for i in 0..2 loop
  if jsonb_typeof(ids->i) is distinct from 'string' or (ids->>i) !~ ('^'||i||'-[0-2]$') then raise exception 'Invalid choices';end if;
  x:=c->'groups'->i->((right(ids->>i,1))::int);
  cost:=cost+(x->>'price')::int;chosen:=chosen+w*(x->>'now')::int+f*(x->>'future')::int;
 end loop;
 if cost>budget then raise exception 'Plan exceeds budget';end if;
 for a in select value from jsonb_array_elements(c->'groups'->0) loop
 for b in select value from jsonb_array_elements(c->'groups'->1) loop
 for z in select value from jsonb_array_elements(c->'groups'->2) loop
  if (a->>'price')::int+(b->>'price')::int+(z->>'price')::int<=budget then
   v:=w*((a->>'now')::int+(b->>'now')::int+(z->>'now')::int)+f*((a->>'future')::int+(b->>'future')::int+(z->>'future')::int);
   best:=greatest(best,v);
  end if;
 end loop;end loop;end loop;
 return round(100.0*chosen/best)::int;
end$$;
create function scope_fan_private.member() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' or not exists(select 1 from public.scope_account_access a where a.user_id=u and a.enabled) then raise exception 'Authenticated invited account required';end if;
 return u;
end$$;
-- Authenticated identity exclusively from JWT. No client user id / score / timestamp accepted.
create function scope_fan_private.write_op(op text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=scope_fan_private.member(); d date:=(clock_timestamp() at time zone 'America/New_York')::date; s text:=p->>'sport'; e text:=p->>'event_id'; g scope_fan_private.games%rowtype; poll scope_fan_private.polls%rowtype; c int; n int; pid uuid; stamp timestamptz;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>8192 then raise exception 'Invalid payload';end if;
 if op='submit_gm' then
  if (p-'sport'-'date'-'ids')<>'{}'::jsonb or s is null or s not in ('NBA','NFL') or p->>'date' is distinct from to_char(d,'YYYY-MM-DD') then raise exception 'Only today’s Eastern challenge is ranked';end if;
  c:=scope_fan_private.gm_score(d,s,p->'ids');
  insert into scope_fan_private.participants(user_id) values(u) on conflict do nothing;
  insert into scope_fan_private.gm_entries(user_id,day,sport,ids,score) values(u,d,s,p->'ids',c) on conflict do nothing;
  if not found then raise exception 'Ranked entry already locked';end if;
  return jsonb_build_object('score',c,'date',to_char(d,'YYYY-MM-DD'),'sport',s,'ranked',true);
 elsif op='pick' then
  if (p-'sport'-'event_id'-'team_id')<>'{}'::jsonb or s is null or s not in ('NBA','NFL') or e is null or e !~ '^[0-9]{1,16}$' then raise exception 'Invalid game selection';end if;
  select * into g from scope_fan_private.games where sport=s and event_id=e for update;
  stamp:=clock_timestamp();
  if not found or g.state<>'pre' or g.starts<=stamp or g.starts>stamp+interval '7 days' or g.observed<stamp-interval '10 minutes' or p->>'team_id' is null or p->>'team_id' not in(g.home_id,g.away_id) then raise exception 'Game unavailable or locked';end if;
  insert into scope_fan_private.participants(user_id) values(u) on conflict do nothing;
  stamp:=clock_timestamp();
  if g.starts<=stamp or g.observed<stamp-interval '10 minutes' then raise exception 'Game unavailable or locked';end if;
  insert into scope_fan_private.predictions(user_id,sport,event_id,team_id,created) values(u,s,e,p->>'team_id',stamp) on conflict do nothing;
  if not found then raise exception 'Prediction already locked';end if;
  return jsonb_build_object('saved',true);
 elsif op='vote' then
  if (p-'poll_id'-'choice')<>'{}'::jsonb or jsonb_typeof(p->'choice') is distinct from 'number' or p->>'choice' !~ '^[0-7]$' or p->>'poll_id' is null then raise exception 'Invalid poll choice';end if;
  c:=(p->>'choice')::int;pid:=(p->>'poll_id')::uuid;
  select * into poll from scope_fan_private.polls where id=pid for update;
  if not found or poll.published>clock_timestamp() or poll.closes<=clock_timestamp() or c>=jsonb_array_length(poll.choices) then raise exception 'Poll closed or invalid choice';end if;
  insert into scope_fan_private.votes(user_id,poll_id,choice) values(u,pid,c) on conflict do nothing;
  if not found then raise exception 'Vote already locked';end if;
  return jsonb_build_object('saved',true);
 elsif op='my_entries' then
  if p<>'{}'::jsonb then raise exception 'Invalid payload';end if;
  return jsonb_build_object('code',(select code from scope_fan_private.participants where user_id=u),
   'gm',coalesce((select jsonb_agg(jsonb_build_object('date',to_char(a.day,'YYYY-MM-DD'),'sport',a.sport,'score',a.score,'ids',a.ids)) from (select * from scope_fan_private.gm_entries where user_id=u order by day desc limit 62)a),'[]'::jsonb),
   'picks',coalesce((select jsonb_agg(jsonb_build_object('sport',a.sport,'event_id',a.event_id,'team_id',a.team_id,'result',case when a.created>=b.starts or b.state='void' or (b.state='final' and b.winner is null) then 'void' when b.state<>'final' then 'pending' when b.winner=a.team_id then 'correct' else 'incorrect' end)) from (select * from scope_fan_private.predictions where user_id=u order by created desc limit 300)a join scope_fan_private.games b using(sport,event_id)),'[]'::jsonb),
   'votes',coalesce((select jsonb_agg(jsonb_build_object('poll_id',a.poll_id,'choice',a.choice)) from (select * from scope_fan_private.votes where user_id=u order by created desc limit 50)a),'[]'::jsonb));
 else raise exception 'Unsupported operation';end if;
end$$;
-- Public reads expose pseudonymous codes, counts and trusted feed provenance only.
create function scope_fan_private.read_op(op text,p jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date:=(statement_timestamp() at time zone 'America/New_York')::date; d date; s text:=p->>'sport'; data jsonb;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>2048 then raise exception 'Invalid payload';end if;
 if op in ('gm_ranks','games','prediction_ranks') then
  if (p-'sport'-'date')<>'{}'::jsonb or s is null or s not in('NBA','NFL') or p->>'date' is null or p->>'date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid date or sport';end if;
  d:=(p->>'date')::date;
 end if;
 if op='gm_ranks' then
  if d<today-30 or d>today then raise exception 'Date outside ranked archive';end if;
  select coalesce(jsonb_agg(to_jsonb(z)),'[]') into data from (select a.score,b.code from scope_fan_private.gm_entries a join scope_fan_private.participants b using(user_id) where a.sport=s and a.day=d order by a.score desc,b.code limit 100)z;
 elsif op='games' then
  if d<today-7 or d>today+7 then raise exception 'Date outside game window';end if;
  select coalesce(jsonb_agg(to_jsonb(z)),'[]') into data from (select sport,event_id,starts,home_name,away_name,home_id,away_id,state,home_score,away_score,winner,source_url,observed,(state='pre' and starts>statement_timestamp() and observed>=statement_timestamp()-interval '10 minutes') as available from scope_fan_private.games where sport=s and starts>=d::timestamp at time zone 'America/New_York' and starts<(d+1)::timestamp at time zone 'America/New_York' order by starts,event_id limit 100)z;
 elsif op='prediction_ranks' then
  if d<>date_trunc('week',d::timestamp)::date or d<date_trunc('week',today::timestamp)::date-56 or d>today then raise exception 'Invalid ranked week';end if;
  select coalesce(jsonb_agg(to_jsonb(z)),'[]') into data from (
   select b.code,count(*) filter(where a.team_id=g.winner) as correct,count(*) as graded,round(100.0*count(*) filter(where a.team_id=g.winner)/count(*),1) as accuracy
   from scope_fan_private.predictions a join scope_fan_private.games g using(sport,event_id) join scope_fan_private.participants b using(user_id)
   where a.sport=s and g.state='final' and g.winner is not null and a.created<g.starts and g.starts>=d::timestamp at time zone 'America/New_York' and g.starts<(d+7)::timestamp at time zone 'America/New_York'
   group by b.code having count(*)>=3 order by (count(*) filter(where a.team_id=g.winner))::numeric/count(*) desc,count(*) desc,b.code limit 100)z;
 elsif op='polls' then
  if p<>'{}'::jsonb then raise exception 'Invalid payload';end if;
  select coalesce(jsonb_agg(to_jsonb(z)),'[]') into data from (select x.id,x.title,x.choices,x.published,x.closes,(x.closes>statement_timestamp()) as open,
   (select jsonb_agg((select count(*) from scope_fan_private.votes v where v.poll_id=x.id and v.choice=i) order by i) from generate_series(0,jsonb_array_length(x.choices)-1)i) as counts
   from scope_fan_private.polls x where x.published<=statement_timestamp() and x.closes>=statement_timestamp()-interval '30 days' order by x.published desc limit 25)z;
 else raise exception 'Unsupported operation';end if;
 return jsonb_build_object('items',data,'asOf',statement_timestamp());
end$$;
-- Only trusted service ingestion may register or settle games; no client supplied result.
create function scope_fan_private.ingest(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text:=p->>'sport';e text:=p->>'event_id';t timestamptz;h text:=p->>'home_id';a text:=p->>'away_id';hn text:=p->>'home_name';an text:=p->>'away_name';st text:=p->>'state';w text:=p->>'winner';hs int;avs int;old scope_fan_private.games%rowtype;stamp timestamptz:=clock_timestamp();src text;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>4096 or s is null or s not in ('NBA','NFL') or e is null or e !~ '^[0-9]{1,16}$' or h is null or h !~ '^[0-9]{1,12}$' or a is null or a !~ '^[0-9]{1,12}$' or h=a or hn is null or an is null or length(hn) not between 1 and 80 or length(an) not between 1 and 80 or st is null or st not in ('pre','in','final') or p->>'starts' is null then raise exception 'Invalid feed event';end if;
 t:=(p->>'starts')::timestamptz;
 if t<stamp-interval '65 days' or t>stamp+interval '14 days' then raise exception 'Event outside ingestion window';end if;
 src:='https://site.api.espn.com/apis/site/v2/sports/'||case s when 'NBA' then 'basketball/nba' else 'football/nfl' end||'/scoreboard?dates='||to_char(t at time zone 'America/New_York','YYYYMMDD')||'&limit=100';
 if p->>'source_url' is distinct from src then raise exception 'Unexpected feed provenance';end if;
 if st='final' then
  if t>stamp or jsonb_typeof(p->'home_score') is distinct from 'number' or jsonb_typeof(p->'away_score') is distinct from 'number' or p->>'home_score' !~ '^[0-9]{1,3}$' or p->>'away_score' !~ '^[0-9]{1,3}$' then raise exception 'Invalid final evidence';end if;
  hs:=(p->>'home_score')::int;avs:=(p->>'away_score')::int;
  if (hs>avs and w is distinct from h) or (avs>hs and w is distinct from a) or (hs=avs and (s<>'NFL' or w is not null)) then raise exception 'Conflicting final evidence';end if;
 elsif w is not null or p->>'home_score' is not null or p->>'away_score' is not null then raise exception 'Nonfinal result prohibited';end if;
 insert into scope_fan_private.games(sport,event_id,starts,home_id,away_id,home_name,away_name,state,home_score,away_score,winner,source_url,observed)
 values(s,e,t,h,a,hn,an,st,hs,avs,w,src,stamp) on conflict do nothing;
 if found then return jsonb_build_object('state',st);end if;
 select * into old from scope_fan_private.games where sport=s and event_id=e for update;
 if old.state='void' then return jsonb_build_object('state','void');end if;
 if old.starts<>t or old.home_id<>h or old.away_id<>a then
  update scope_fan_private.games set state='void',winner=null,home_score=null,away_score=null,observed=stamp where sport=s and event_id=e;
  return jsonb_build_object('state','void');end if;
 if (old.state='final' and st<>'final') or (old.state='in' and st='pre') or old.observed>stamp then return jsonb_build_object('state',old.state);end if;
 update scope_fan_private.games set state=st,home_score=hs,away_score=avs,winner=w,source_url=src,observed=stamp where sport=s and event_id=e;
 return jsonb_build_object('state',st);
end$$;
create function scope_fan_private.publish_poll(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare title text:=p->>'title'; cs jsonb:=p->'choices'; close_time timestamptz; pid uuid;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>3000 or title is null or length(trim(title)) not between 4 and 160 or jsonb_typeof(cs) is distinct from 'array' then raise exception 'Invalid poll';end if;
 if jsonb_array_length(cs) not between 2 and 8 or exists(select 1 from jsonb_array_elements(cs)x where jsonb_typeof(x)<>'string' or length(trim(x#>>'{}')) not between 1 and 80) or (select count(distinct lower(trim(x#>>'{}'))) from jsonb_array_elements(cs)x)<>jsonb_array_length(cs) then raise exception 'Invalid poll choices';end if;
 close_time:=(p->>'closes')::timestamptz;
 if close_time is null or close_time<=clock_timestamp() or close_time>clock_timestamp()+interval '30 days' then raise exception 'Invalid poll window';end if;
 insert into scope_fan_private.polls(title,choices,closes) values(trim(title),cs,close_time) returning id into pid;
 return jsonb_build_object('id',pid);
end$$;
-- Lock default EXECUTE and keep all SECURITY DEFINER routines in non-exposed schema.
revoke all on all functions in schema scope_fan_private from public,anon,authenticated,service_role;
grant execute on function scope_fan_private.read_op(text,jsonb) to anon,authenticated;
grant execute on function scope_fan_private.write_op(text,jsonb) to authenticated;
grant execute on function scope_fan_private.ingest(jsonb),scope_fan_private.publish_poll(jsonb) to service_role;
create function public.scope_fan_read_v1(op text,p jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.read_op(op,p)$$;
create function public.scope_fan_competition_v1(op text,p jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.write_op(op,p)$$;
create function public.scope_fan_ingest_v1(p jsonb) returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.ingest(p)$$;
create function public.scope_fan_publish_poll_v1(p jsonb) returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.publish_poll(p)$$;
revoke all on function public.scope_fan_read_v1(text,jsonb),public.scope_fan_competition_v1(text,jsonb),public.scope_fan_ingest_v1(jsonb),public.scope_fan_publish_poll_v1(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.scope_fan_read_v1(text,jsonb) to anon,authenticated;
grant execute on function public.scope_fan_competition_v1(text,jsonb) to authenticated;
grant execute on function public.scope_fan_ingest_v1(jsonb),public.scope_fan_publish_poll_v1(jsonb) to service_role;
commit;

