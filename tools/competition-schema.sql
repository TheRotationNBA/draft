-- Additive Full Scope Competition Center. No changes to existing staff, fantasy or simulation data.
create schema if not exists scope_comp;
revoke all on schema scope_comp from public, anon, authenticated;
grant usage on schema scope_comp to service_role;
create table if not exists scope_comp.questions(
 id text primary key, mode text not null check(mode in ('NBA','NFL','Movies','Draft','Trade','Fantasy')),
 prompt text not null, choices jsonb not null check(jsonb_typeof(choices)='array' and jsonb_array_length(choices)=4),
 answer integer not null check(answer between 0 and 3), hints jsonb not null check(jsonb_typeof(hints)='array' and jsonb_array_length(hints)=3), source text not null
);
create table if not exists scope_comp.results(
 actor text not null check(actor ~ '^[0-9a-f]{64}$'), day date not null, score integer not null check(score between 0 and 600),
 breakdown jsonb not null, created timestamptz not null default now(), primary key(actor,day)
);
create index if not exists comp_results_day on scope_comp.results(day,score desc);
create table if not exists scope_comp.hint_uses(
 actor text not null, day date not null, qid text not null references scope_comp.questions(id),
 hint int not null check(hint between 0 and 2), primary key(actor,day,qid,hint)
);
create table if not exists scope_comp.polls(id int primary key, title text not null, choices jsonb not null);
create table if not exists scope_comp.poll_votes(actor text not null, week date not null, poll int not null references scope_comp.polls(id), choice int not null check(choice between 0 and 3), primary key(actor,week));
create table if not exists scope_comp.takes(id bigint generated always as identity primary key, title text not null, body text not null, sport text not null check(sport in ('NBA','NFL','Movies','Both')), closes timestamptz not null, outcome text check(outcome in ('yes','no','void')), created timestamptz not null default now());
create table if not exists scope_comp.take_votes(actor text not null, take bigint not null references scope_comp.takes(id), choice text not null check(choice in ('yes','no')), primary key(actor,take));
create table if not exists scope_comp.nick_targets(day date primary key, actor text not null, foreign key(actor,day) references scope_comp.results(actor,day));
create table if not exists scope_comp.events(actor text not null, day date not null, feature text not null, primary key(actor,day,feature));
create index if not exists comp_events_day on scope_comp.events(day,feature);
create table if not exists scope_comp.subscribers(day date primary key, total int not null check(total>=0));
do $$ declare t text; begin
 foreach t in array array['questions','results','hint_uses','polls','poll_votes','takes','take_votes','nick_targets','events','subscribers'] loop
  execute format('alter table scope_comp.%I enable row level security',t);
  execute format('revoke all on table scope_comp.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update on table scope_comp.%I to service_role',t);
 end loop;
end $$;
grant usage,select on all sequences in schema scope_comp to service_role;
insert into scope_comp.polls values
(1,'If you were rebuilding today, what would you prioritize?','["Draft picks","Young stars","Cap flexibility","Coaching"]'),
(2,'Which basketball skill is most valuable in the playoffs?','["Shot creation","Point-of-attack defense","Playmaking","Rim protection"]'),
(3,'What would you invest in first to build a football contender?','["Quarterback","Offensive line","Pass rush","Secondary"]'),
(4,'Which draft strategy do you favor?','["Best available","Biggest need","Trade down","Trade up"]'),
(5,'What makes a trade great?','["Immediate impact","Future upside","Cap relief","Balanced fit"]'),
(6,'Which article should Nick write next?','["NBA draft","NFL draft","Fantasy strategy","Movie debate"]'),
(7,'What should matter most when grading a GM?','["Titles","Development","Asset value","Consistency"]'),
(8,'What is your favorite movie challenge?','["Classic films","Modern blockbusters","Comedy","Sports films"]')
on conflict(id) do nothing;
create or replace function scope_comp.daily_questions(d date)
returns setof scope_comp.questions language sql stable security invoker set search_path = '' as $$
 select q.* from scope_comp.questions q join (
  select id,row_number() over(partition by mode order by md5(id),id)-1 as slot,count(*) over(partition by mode) as n from scope_comp.questions
 ) r on r.id=q.id where r.slot=mod((d-date '2026-01-01')::bigint,r.n)
$$;
revoke all on function scope_comp.daily_questions(date) from public,anon,authenticated;
grant execute on function scope_comp.daily_questions(date) to service_role;
create or replace function public.scope_competition_v1(op text, player_hash text, p jsonb default '{}'::jsonb, staff_id uuid default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 d date := (now() at time zone 'America/New_York')::date;
 w date := date_trunc('week',d)::date;
 m date := date_trunc('month',d)::date;
 scope text; since date; until_day date; response jsonb; rec record; rowq record; entry jsonb;
 total int:=0; earned int; picked int; used int; breakdown jsonb:='{}'; detail jsonb:='[]';
 poll_id int; target_id bigint; chosen text; code text; dayarg date;
 is_staff boolean:=false;
begin
 if player_hash is null or player_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid player'; end if;
 if staff_id is not null then
  select exists(select 1 from public.scope_staff s where s.member=staff_id and s.enabled and s.level='admin') into is_staff;
 end if;
 if op in ('hint','submit') then perform pg_advisory_xact_lock(hashtextextended(player_hash||d::text,0));end if;
 if op='daily' then
  select jsonb_build_object('day',d,'questions',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'mode',q.mode,'prompt',q.prompt,'choices',q.choices,'revealed',coalesce((select jsonb_agg(jsonb_build_object('index',u.hint,'text',q.hints->>u.hint) order by u.hint) from scope_comp.hint_uses u where u.actor=player_hash and u.day=d and u.qid=q.id),'[]')) order by array_position(array['NBA','NFL','Movies','Draft','Trade','Fantasy'],q.mode)) from scope_comp.daily_questions(d) q),'[]'::jsonb),
   'result',(select jsonb_build_object('score',r.score,'breakdown',r.breakdown) from scope_comp.results r where r.actor=player_hash and r.day=d),
   'nick',(select r.score from scope_comp.nick_targets n join scope_comp.results r on r.day=n.day and r.actor=n.actor where n.day=d)) into response;
  return response;
 elsif op='hint' then
  if p->>'day' is distinct from d::text or (p->>'index') !~ '^[0-2]$' or exists(select 1 from scope_comp.results r where r.actor=player_hash and r.day=d) then raise exception 'Hint unavailable';end if;
  select * into rowq from scope_comp.daily_questions(d) q where q.id=p->>'id';
  if not found then raise exception 'Question unavailable';end if;
  used:=(p->>'index')::int;
  insert into scope_comp.hint_uses(actor,day,qid,hint) values(player_hash,d,rowq.id,used) on conflict do nothing;
  return jsonb_build_object('index',used,'text',rowq.hints->>used);
 elsif op='submit' then
  if p->>'day' is distinct from d::text or jsonb_typeof(p->'answers') is distinct from 'array' or jsonb_array_length(p->'answers')<>6 then raise exception 'Challenge expired or incomplete'; end if;
  if exists(select 1 from scope_comp.results r where r.actor=player_hash and r.day=d) then raise exception 'One ranked entry per day'; end if;
  for rowq in select * from scope_comp.daily_questions(d) loop
   select value into entry from jsonb_array_elements(p->'answers') where value->>'id'=rowq.id;
   if not found or (select count(*) from jsonb_array_elements(p->'answers') where value->>'id'=rowq.id)<>1 then raise exception 'Missing or repeated answer'; end if;
   if (entry->>'choice') !~ '^[0-3]$' or entry->>'choice' is null then raise exception 'Invalid choice or hint count'; end if;
   picked:=(entry->>'choice')::int; select count(*) into used from scope_comp.hint_uses u where u.actor=player_hash and u.day=d and u.qid=rowq.id;
   earned:=case when picked=rowq.answer then 100-used*25 else 0 end;
   total:=total+earned;breakdown:=breakdown||jsonb_build_object(rowq.mode,earned);
   detail:=detail||jsonb_build_array(jsonb_build_object('mode',rowq.mode,'prompt',rowq.prompt,'correct',rowq.choices->>rowq.answer,'selected',rowq.choices->>picked,'score',earned,'source',rowq.source));
  end loop;
  if (select count(*) from jsonb_object_keys(breakdown))<>6 then raise exception 'Question bank unavailable'; end if;
  insert into scope_comp.results(actor,day,score,breakdown) values(player_hash,d,total,breakdown);
  return jsonb_build_object('score',total,'breakdown',breakdown,'detail',detail,'day',d,'nick',(select r.score from scope_comp.nick_targets n join scope_comp.results r on r.day=n.day and r.actor=n.actor where n.day=d));
 elsif op='ranks' then
  scope:=coalesce(p->>'mode','All');
  if scope not in ('All','NBA','NFL','Movies','Draft','Trade','Fantasy') then raise exception 'Invalid mode'; end if;
  since:=case p->>'period' when 'Daily' then d when 'Weekly' then w when 'Monthly' then m when 'All-time' then date '2000-01-01' else d end;
  if p->>'period'='Monthly' and p ? 'month' then
   if (p->>'month') !~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' then raise exception 'Invalid month';end if;
   since:=(p->>'month'||'-01')::date;if since>m then raise exception 'Invalid month';end if;
  end if;
  until_day:=case when p->>'period'='Monthly' then (since+interval '1 month')::date else d+1 end;
  select coalesce(jsonb_agg(to_jsonb(z)),'[]') into response from (
   select left(r.actor,12) code, sum(case when scope='All' then r.score else coalesce((r.breakdown->>scope)::int,0) end)::int points,count(*)::int entries, bool_or(r.actor=player_hash) mine
   from scope_comp.results r where r.day>=since and r.day<until_day group by r.actor order by points desc,min(r.created),r.actor limit 50
  ) z;
  return jsonb_build_object('leaders',response,'from',since,'day',d);
 elsif op='profile' then
  select jsonb_build_object('code',left(player_hash,12),'day',d,'played',count(*),'points',coalesce(sum(score),0),'best',coalesce(max(score),0),'perfect',count(*) filter(where score=600),'history',coalesce((select jsonb_agg(to_jsonb(z)) from (select r2.day,r2.score,r2.breakdown from scope_comp.results r2 where r2.actor=player_hash order by day desc limit 60)z),'[]'),
  'takes', (select jsonb_build_object('correct',count(*) filter(where tv.choice=t.outcome),'resolved',count(*) filter(where t.outcome in ('yes','no'))) from scope_comp.take_votes tv join scope_comp.takes t on t.id=tv.take where tv.actor=player_hash))
  into response from scope_comp.results r where r.actor=player_hash;
  return response;
 elsif op='duel' then
  code:=p->>'code'; if code !~ '^[0-9a-f]{12}$' or code=left(player_hash,12) then raise exception 'Enter another GM code';end if;
  select jsonb_build_object('code',code,'common',count(*),'wins',count(*) filter(where a.score>b.score),'losses',count(*) filter(where a.score<b.score),'ties',count(*) filter(where a.score=b.score),'your_points',coalesce(sum(a.score),0),'their_points',coalesce(sum(b.score),0)) into response
  from scope_comp.results a join scope_comp.results b on b.day=a.day and left(b.actor,12)=code where a.actor=player_hash;
  return response;
 elsif op in ('poll','vote_poll') then
  poll_id:=1+mod(((w-date '1970-01-05')/7),8);
  if op='vote_poll' then
   if p->>'week' is distinct from w::text or (p->>'choice') !~ '^[0-3]$' then raise exception 'Invalid vote';end if;
   insert into scope_comp.poll_votes(actor,week,poll,choice) values(player_hash,w,poll_id,(p->>'choice')::int) on conflict do nothing;
  end if;
  return (select jsonb_build_object('week',w,'id',id,'title',title,'choices',choices,'mine',(select v.choice from scope_comp.poll_votes v where v.actor=player_hash and v.week=w),
   'counts', (select jsonb_agg((select count(*) from scope_comp.poll_votes v where v.week=w and v.choice=x) order by x) from generate_series(0,3)x)) from scope_comp.polls where id=poll_id);
 elsif op in ('takes','vote_take') then
  if op='vote_take' then
   target_id:=(p->>'id')::bigint; chosen:=p->>'choice';
   if chosen is null or chosen not in ('yes','no') or not exists(select 1 from scope_comp.takes t where t.id=target_id and t.closes>now() and t.outcome is null) then raise exception 'Voting closed';end if;
   insert into scope_comp.take_votes(actor,take,choice) values(player_hash,target_id,chosen) on conflict do nothing;
  end if;
  return coalesce((select jsonb_agg(to_jsonb(z)) from (select t.id,t.title,t.body,t.sport,t.closes,t.outcome,
   (select v.choice from scope_comp.take_votes v where v.take=t.id and v.actor=player_hash) mine,
   (select count(*) from scope_comp.take_votes v where v.take=t.id and v.choice='yes') yes,
   (select count(*) from scope_comp.take_votes v where v.take=t.id and v.choice='no') no
   from scope_comp.takes t order by t.created desc limit 30)z),'[]');
 elsif op='event' then
  chosen:=p->>'feature';
  if chosen not in ('Competition Center','Daily Challenge','Leaderboard','Beat Nick','GM Legacy','Achievements','Fan Poll','Draft Stock Watch','Head to Head','My Dashboard','Championship','GM War Room','Hot Takes','Subscribe click','NBA draft completed','NFL draft completed','NBA trade applied','NFL trade applied','Quote practice') then raise exception 'Unsupported event';end if;
  insert into scope_comp.events(actor,day,feature) values(player_hash,d,chosen) on conflict do nothing;
  return '{"ok":true}'::jsonb;
 elsif left(op,6)='admin_' then
  if not is_staff then raise exception 'Staff only';end if;
  if op='admin_stats' then
   return jsonb_build_object(
    'features',coalesce((select jsonb_agg(to_jsonb(z)) from (select feature,count(*) browser_days,count(distinct e.actor) browsers from scope_comp.events e where day>=d-29 group by feature order by browser_days desc)z),'[]'),
    'days',coalesce((select jsonb_agg(to_jsonb(z)) from (select day,count(*) entries,sum(score) points from scope_comp.results where day>=d-29 group by day order by day)z),'[]'),
    'subscribers',coalesce((select jsonb_agg(to_jsonb(z)) from (select su.day,su.total from scope_comp.subscribers su order by su.day desc limit 60)z),'[]'),
    'targets',coalesce((select jsonb_agg(to_jsonb(z)) from (select n.day,left(n.actor,12) code,r.score from scope_comp.nick_targets n join scope_comp.results r on r.actor=n.actor and r.day=n.day order by n.day desc limit 30)z),'[]'),
    'takes',coalesce((select jsonb_agg(to_jsonb(z)) from (select id,title,body,sport,closes,outcome from scope_comp.takes order by created desc limit 30)z),'[]'));
  elsif op='admin_take' then
   if trim(coalesce(p->>'title',''))='' or length(p->>'title')>180 or trim(coalesce(p->>'body',''))='' or length(p->>'body')>1500 or p->>'sport' not in ('NBA','NFL','Movies','Both') or (p->>'closes')::timestamptz<=now() or (p->>'closes')::timestamptz>now()+interval '1 year' then raise exception 'Check prediction title, details and close date';end if;
   insert into scope_comp.takes(title,body,sport,closes) values(trim(p->>'title'),trim(p->>'body'),p->>'sport',(p->>'closes')::timestamptz);
   return '{"ok":true}';
  elsif op='admin_resolve' then
   chosen:=p->>'outcome'; target_id:=(p->>'id')::bigint;
   if chosen not in ('yes','no','void') then raise exception 'Choose a resolution';end if;
   update scope_comp.takes set outcome=chosen where id=target_id and outcome is null and (closes<=now() or chosen='void');
   if not found then raise exception 'Take must be closed or voided';end if;return '{"ok":true}';
  elsif op='admin_target' then
   dayarg:=(p->>'day')::date;code:=p->>'code';if code !~ '^[0-9a-f]{12}$' then raise exception 'Invalid GM code';end if;
   select r.actor into chosen from scope_comp.results r where r.day=dayarg and left(r.actor,12)=code;
   if not found then raise exception 'No completed challenge for that Nick GM code and date';end if;
   insert into scope_comp.nick_targets(day,actor) values(dayarg,chosen) on conflict(day) do update set actor=excluded.actor;return '{"ok":true}';
  elsif op='admin_subscribers' then
   if (p->>'total') !~ '^\d{1,9}$' then raise exception 'Enter actual subscriber count';end if;
   insert into scope_comp.subscribers(day,total) values(d,(p->>'total')::int) on conflict(day) do update set total=excluded.total;return '{"ok":true}';
  end if;
 end if;
 raise exception 'Unsupported request';
end $$;
revoke all on function public.scope_competition_v1(text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.scope_competition_v1(text,text,jsonb,uuid) to service_role;
