-- STAGED ONLY. Dependency: tools/fan-competition-schema.sql + account access migration.
-- No production apply. Existing fan competition data and browser-GM competition remain untouched.
begin;
create table scope_fan_private.friend_challenges(
 id uuid primary key default gen_random_uuid(),
 creator uuid not null references scope_fan_private.participants(user_id) on delete cascade,
 opponent uuid references scope_fan_private.participants(user_id) on delete cascade,
 sport text not null check(sport in ('NBA','NFL')),
 start_day date not null,end_day date not null check(end_day=start_day+6),
 state text not null default 'pending' check(state in('pending','accepted','withdrawn')),
 revision int not null default 1 check(revision between 1 and 8),
 invite_hash bytea unique, created timestamptz not null default clock_timestamp(),updated timestamptz not null default clock_timestamp(),
 check(creator is distinct from opponent),
 check((state='pending' and opponent is null and invite_hash is not null) or (state='accepted' and opponent is not null and invite_hash is null) or (state='withdrawn' and invite_hash is null))
);
create index fan_friend_creator on scope_fan_private.friend_challenges(creator,created desc);
create index fan_friend_opponent on scope_fan_private.friend_challenges(opponent,created desc);
create table scope_fan_private.friend_attempts(
 user_id uuid primary key references auth.users(id) on delete cascade, bucket bigint not null, attempts int not null check(attempts between 1 and 31)
);
alter table scope_fan_private.friend_challenges enable row level security;
alter table scope_fan_private.friend_attempts enable row level security;
revoke all on scope_fan_private.friend_challenges,scope_fan_private.friend_attempts from public,anon,authenticated,service_role;
-- Public monthly GM leaderboard; no account UUID, email, choices or private challenge data.
create function scope_fan_private.monthly_gm(p jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare current_month date:=date_trunc('month',statement_timestamp() at time zone 'America/New_York')::date;
 m date; s text:=p->>'sport'; data jsonb; n int; closed boolean;
begin
 if jsonb_typeof(p) is distinct from 'object' or (p-'sport'-'month')<>'{}'::jsonb or octet_length(p::text)>512 or s is null or s not in('NBA','NFL') or p->>'month' is null or p->>'month' !~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' then raise exception 'Invalid month or sport';end if;
 m:=(p->>'month'||'-01')::date;
 if m>current_month or m<(current_month-interval '11 months')::date then raise exception 'Month outside archive';end if;closed:=m<current_month;
 with totals as (
  select b.code,sum(a.score)::int as points,count(*)::int as days
  from scope_fan_private.gm_entries a join scope_fan_private.participants b using(user_id)
  where a.sport=s and a.day>=m and a.day<(m+interval '1 month')::date group by b.code
 ), ranked as (
  select code,points,days,dense_rank() over(order by points desc,days desc)::int as rank
  from totals where days>=5
 ), board as (
  select t.code,t.points,t.days,r.rank,(closed and coalesce(r.rank=1,false)) as champion
  from totals t left join ranked r using(code)
 )
 select coalesce((select jsonb_agg(to_jsonb(z) order by z.rank asc nulls last,z.points desc,z.days desc,z.code) from (select * from board order by rank asc nulls last,points desc,days desc,code limit 100)z),'[]'::jsonb),
 (select count(*)::int from board where champion) into data,n;
 return jsonb_build_object('items',data,'asOf',statement_timestamp(),'month',to_char(m,'YYYY-MM'),'closed',closed,'championsTotal',n,'minimumDays',5);
end$$;
-- One fixed-window attempt counter per account: no account lookup, contact or email discovery.
create function scope_fan_private.friend_attempt(u uuid) returns boolean language plpgsql set search_path='' as $$
declare b bigint:=floor(extract(epoch from clock_timestamp())/900)::bigint; n int;
begin
 insert into scope_fan_private.friend_attempts as a(user_id,bucket,attempts) values(u,b,1)
 on conflict(user_id) do update set bucket=excluded.bucket,attempts=case when a.bucket=excluded.bucket then least(31,a.attempts+1) else 1 end
 returning attempts into n;return n<=30;
end$$;
create function scope_fan_private.friend_active(u uuid,d date) returns int language sql stable set search_path='' as $$
 select count(*)::int from scope_fan_private.friend_challenges f
 where (f.creator=u or f.opponent=u) and ((f.state='pending' and f.start_day>d) or (f.state='accepted' and f.end_day>=d))
$$;
create function scope_fan_private.friend_list(u uuid,d date) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'challenge_id',f.id,'revision',f.revision,'sport',f.sport,'start',to_char(f.start_day,'YYYY-MM-DD'),'end',to_char(f.end_day,'YYYY-MM-DD'),
 'status',case when f.state='withdrawn' then 'withdrawn' when f.state='pending' and f.start_day<=d then 'expired' when f.state='pending' then 'pending' when f.end_day<d then 'closed' when f.start_day>d then 'scheduled' else 'live' end,
 'creator',f.creator=u,'opponent_code',case when f.state='accepted' then rival.code else null end,
 'can_rotate',f.creator=u and f.state='pending' and f.start_day>d and f.revision<4,
 'can_withdraw',f.state in('pending','accepted') and f.end_day>=d and (f.state='accepted' or f.start_day>d),
 'common_days',case when f.state='accepted' then coalesce(t.common,0) else 0 end,
 'your_points',case when f.state='accepted' then coalesce(t.mine,0) else 0 end,
 'their_points',case when f.state='accepted' then coalesce(t.theirs,0) else 0 end,
 'wins',case when f.state='accepted' then coalesce(t.wins,0) else 0 end,
 'losses',case when f.state='accepted' then coalesce(t.losses,0) else 0 end,
 'ties',case when f.state='accepted' then coalesce(t.ties,0) else 0 end,
 'result',case when f.state<>'accepted' then null when f.end_day>=d then 'provisional' when t.common<3 then 'insufficient' when t.mine>t.theirs then 'win' when t.mine<t.theirs then 'loss' else 'tie' end
 ) order by f.created desc),'[]'::jsonb)
 from (select * from scope_fan_private.friend_challenges f where f.creator=u or f.opponent=u order by f.created desc limit 30) f
 left join scope_fan_private.participants rival on rival.user_id=(case when f.creator=u then f.opponent else f.creator end)
 left join lateral (
  select count(*)::int as common,coalesce(sum(a.score),0)::int as mine,coalesce(sum(b.score),0)::int as theirs,
  count(*) filter(where a.score>b.score)::int as wins,count(*) filter(where a.score<b.score)::int as losses,count(*) filter(where a.score=b.score)::int as ties
  from scope_fan_private.gm_entries a join scope_fan_private.gm_entries b on b.day=a.day and b.sport=a.sport and b.user_id=(case when f.creator=u then f.opponent else f.creator end)
  where f.state='accepted' and a.user_id=u and a.sport=f.sport and a.day between f.start_day and f.end_day
 ) t on true
$$;
-- Authenticated-only operations. Invitation token is generated server-side, hashed at rest, returned only upon create/rotate.
create function scope_fan_private.friend_op(op text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=scope_fan_private.member();d date:=(clock_timestamp() at time zone 'America/New_York')::date;
 f scope_fan_private.friend_challenges%rowtype; c uuid; rid int; token text; s text:=p->>'sport'; digest bytea; first_user uuid; second_user uuid;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>2048 then raise exception 'Invalid payload';end if;
 if op='friends_list' then
  if p<>'{}'::jsonb then raise exception 'Invalid payload';end if;
  return jsonb_build_object('items',scope_fan_private.friend_list(u,d),'asOf',clock_timestamp());
 elsif op='friend_create' then
  if (p-'sport')<>'{}'::jsonb or s is null or s not in('NBA','NFL') then raise exception 'Invalid sport';end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,4217));
  d:=(clock_timestamp() at time zone 'America/New_York')::date;
  if not exists(select 1 from public.scope_account_access a where a.user_id=u and a.enabled) then raise exception 'Authenticated invited account required';end if;
  if (select count(*) from scope_fan_private.friend_challenges where creator=u and created>=clock_timestamp()-interval '24 hours')>=5
   or (select count(*) from scope_fan_private.friend_challenges where creator=u and state='pending' and start_day>d)>=3
   or scope_fan_private.friend_active(u,d)>=5 then return jsonb_build_object('created',false,'limited',true);end if;
  insert into scope_fan_private.participants(user_id) values(u) on conflict do nothing;
  token:=gen_random_uuid()::text;
  insert into scope_fan_private.friend_challenges(creator,sport,start_day,end_day,invite_hash) values(u,s,d+1,d+7,sha256(convert_to(token,'UTF8'))) returning * into f;
  return jsonb_build_object('created',true,'challenge_id',f.id,'revision',f.revision,'sport',f.sport,'start',to_char(f.start_day,'YYYY-MM-DD'),'end',to_char(f.end_day,'YYYY-MM-DD'),'invite_code',token);
 elsif op in('friend_preview','friend_accept') then
  if (case when op='friend_preview' then p-'code' else p-'code'-'revision' end)<>'{}'::jsonb or p->>'code' is null or p->>'code' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then raise exception 'Invalid invitation';end if;
  if op='friend_accept' and (jsonb_typeof(p->'revision') is distinct from 'number' or p->>'revision' !~ '^[1-8]$') then raise exception 'Invalid revision';end if;
  if not scope_fan_private.friend_attempt(u) then return jsonb_build_object('available',false,'accepted',false,'limited',true);end if;
  digest:=sha256(convert_to(lower(p->>'code'),'UTF8'));
  select * into f from scope_fan_private.friend_challenges where invite_hash=digest and state='pending';
  if not found or f.creator=u or f.start_day<=d or not exists(select 1 from public.scope_account_access a where a.user_id=f.creator and a.enabled) then return jsonb_build_object('available',false,'accepted',false);end if;
  if op='friend_preview' then return jsonb_build_object('available',true,'sport',f.sport,'revision',f.revision,'start',to_char(f.start_day,'YYYY-MM-DD'),'end',to_char(f.end_day,'YYYY-MM-DD'));end if;
  rid:=(p->>'revision')::int;
  -- Deterministic lock order across both participants. Recheck token, state, revision and cutoff after waiting.
  first_user:=least(u,f.creator);second_user:=greatest(u,f.creator);
  perform pg_advisory_xact_lock(hashtextextended(first_user::text,4217));perform pg_advisory_xact_lock(hashtextextended(second_user::text,4217));
  select * into f from scope_fan_private.friend_challenges where invite_hash=digest and state='pending' for update;
  d:=(clock_timestamp() at time zone 'America/New_York')::date;
  if not found or f.creator=u or f.start_day<=d or f.revision<>rid or not exists(select 1 from public.scope_account_access a where a.user_id=f.creator and a.enabled) or not exists(select 1 from public.scope_account_access a where a.user_id=u and a.enabled) then return jsonb_build_object('accepted',false);end if;
  if scope_fan_private.friend_active(u,d)>=5 then return jsonb_build_object('accepted',false,'limited',true);end if;
  insert into scope_fan_private.participants(user_id) values(u) on conflict do nothing;
  d:=(clock_timestamp() at time zone 'America/New_York')::date;
  if f.start_day<=d then return jsonb_build_object('accepted',false);end if;
  update scope_fan_private.friend_challenges set opponent=u,state='accepted',invite_hash=null,revision=revision+1,updated=clock_timestamp() where id=f.id and revision=rid and state='pending';
  return jsonb_build_object('accepted',found);
 elsif op in('friend_rotate','friend_withdraw') then
  if (p-'challenge_id'-'revision')<>'{}'::jsonb or p->>'challenge_id' is null or p->>'challenge_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' or jsonb_typeof(p->'revision') is distinct from 'number' or p->>'revision' !~ '^[1-8]$' then raise exception 'Invalid challenge or revision';end if;
  c:=(p->>'challenge_id')::uuid;rid:=(p->>'revision')::int;
  select * into f from scope_fan_private.friend_challenges where id=c and (creator=u or opponent=u) for update;
  d:=(clock_timestamp() at time zone 'America/New_York')::date;
  if not found or f.revision<>rid or not exists(select 1 from public.scope_account_access a where a.user_id=u and a.enabled) then return jsonb_build_object('saved',false);end if;
  if op='friend_rotate' then
   if f.creator<>u or f.state<>'pending' or f.start_day<=d or f.revision>=4 then return jsonb_build_object('saved',false);end if;
   token:=gen_random_uuid()::text;
   update scope_fan_private.friend_challenges set invite_hash=sha256(convert_to(token,'UTF8')),revision=revision+1,updated=clock_timestamp() where id=c and revision=rid;
   return jsonb_build_object('saved',found,'invite_code',token,'challenge_id',c,'revision',rid+1,'sport',f.sport,'start',to_char(f.start_day,'YYYY-MM-DD'),'end',to_char(f.end_day,'YYYY-MM-DD'));
  end if;
  if f.state not in('pending','accepted') or f.end_day<d or (f.state='pending' and f.start_day<=d) then return jsonb_build_object('saved',false);end if;
  update scope_fan_private.friend_challenges set state='withdrawn',invite_hash=null,revision=revision+1,updated=clock_timestamp() where id=c and revision=rid;
  return jsonb_build_object('saved',found);
 else raise exception 'Unsupported friend action';end if;
end$$;
revoke all on function scope_fan_private.monthly_gm(jsonb),scope_fan_private.friend_attempt(uuid),scope_fan_private.friend_active(uuid,date),scope_fan_private.friend_list(uuid,date),scope_fan_private.friend_op(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function scope_fan_private.monthly_gm(jsonb) to anon,authenticated;
grant execute on function scope_fan_private.friend_op(text,jsonb) to authenticated;
-- Preserve original endpoints and operations; only route new operation names to new private routines.
create or replace function public.scope_fan_read_v1(op text,p jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select case when op='monthly_gm_ranks' then scope_fan_private.monthly_gm(p) else scope_fan_private.read_op(op,p) end$$;
create or replace function public.scope_fan_competition_v1(op text,p jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select case when op in('friends_list','friend_create','friend_preview','friend_accept','friend_rotate','friend_withdraw') then scope_fan_private.friend_op(op,p) else scope_fan_private.write_op(op,p) end$$;
revoke all on function public.scope_fan_read_v1(text,jsonb),public.scope_fan_competition_v1(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.scope_fan_read_v1(text,jsonb) to anon,authenticated;
grant execute on function public.scope_fan_competition_v1(text,jsonb) to authenticated;
commit;
