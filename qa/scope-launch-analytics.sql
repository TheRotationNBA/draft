-- Staged only. Aggregate launch dashboard; no event collection or existing schema changes.
-- Do not deploy until the owner verifies the two exact authorized staff identities and approves rollout.
begin;
create table rotation_private.launch_analytics_access(
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default true
);
alter table rotation_private.launch_analytics_access enable row level security;
revoke all on rotation_private.launch_analytics_access from public,anon,authenticated,service_role;
-- Deliberately empty: a database owner must enroll only the verified John/Nick staff UUIDs.
create function public.scope_launch_analytics_v1(actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare today_et date:=(now() at time zone 'America/New_York')::date; first_et date:=today_et-29; result jsonb;
begin
 if actor is null or not exists(
  select 1 from rotation_private.launch_analytics_access x
  join public.scope_staff s on s.member=x.user_id
  join auth.users u on u.id=x.user_id
  where x.user_id=actor and x.enabled and s.enabled and s.level='admin'
   and u.email_confirmed_at is not null and not u.is_anonymous and lower(u.email)=s.email
 ) then raise exception 'Launch analytics access not approved' using errcode='42501';end if;
 with accounts as (
  select u.created_at,exists(select 1 from public.scope_account_access a where a.user_id=u.id and a.enabled) as enrolled
  from auth.users u where u.email_confirmed_at is not null and not u.is_anonymous
   and not exists(select 1 from public.scope_staff s where s.member=u.id)
 ), meter as (
  select day,browsers,drafts,trades from rotation_private.metrics where day between first_et and today_et
 ), feature_events as (
  select e.actor,e.day,e.feature from scope_comp.events e where e.day between first_et and today_et
   and feature in ('Competition Center','Daily Challenge','Leaderboard','Beat Nick','GM Legacy','Achievements','Fan Poll','Draft Stock Watch','Head to Head','My Dashboard','Championship','GM War Room','Hot Takes','Subscribe click','NBA draft completed','NFL draft completed','NBA trade applied','NFL trade applied','Quote practice')
 ), feature_rows as (
  select fe.feature,count(*) browser_days,count(distinct fe.actor) browser_codes from feature_events fe group by fe.feature
 ), repeat_codes as (
  select fe.actor from feature_events fe group by fe.actor having count(distinct fe.day)>=2
 )
 select jsonb_build_object(
  'schema',1,'generated_at',now(),
  'period',jsonb_build_object('from',first_et,'to',today_et,'timezone','America/New_York','today_partial',true),
  'accounts',jsonb_build_object(
    'verified_enrolled_total',(select count(*) from accounts where enrolled),
    'verified_enrolled_created',(select count(*) from accounts where enrolled and (created_at at time zone 'America/New_York')::date between first_et and today_et),
    'confirmed_nonstaff_auth_total',(select count(*) from accounts),
    'confirmed_nonstaff_auth_created',(select count(*) from accounts where (created_at at time zone 'America/New_York')::date between first_et and today_et)
  ),
  'site',jsonb_build_object(
   'recorded_days',(select count(*) from meter),
   'reported_browser_days',(select coalesce(sum(browsers),0) from meter),
   'reported_drafts',(select coalesce(sum(drafts),0) from meter),
   'reported_trades',(select coalesce(sum(trades),0) from meter),
   'days',coalesce((select jsonb_agg(jsonb_build_object('day',day,'browser_days',browsers,'drafts',drafts,'trades',trades) order by day) from meter),'[]'::jsonb)
  ),
  'features',jsonb_build_object(
   'records',(select count(*) from feature_events),
   'observed_codes',(select count(distinct fe.actor) from feature_events fe),
   'repeat_codes',(select count(*) from repeat_codes),
   'recorded_days',(select count(distinct day) from feature_events),
   'rows',coalesce((select jsonb_agg(jsonb_build_object('feature',feature,'browser_days',browser_days,'browser_codes',browser_codes) order by browser_days desc,feature) from feature_rows),'[]'::jsonb)
  ),
  'engagement',jsonb_build_object(
   'ranked_entries',(select count(*) from scope_comp.results where day between first_et and today_et),
   'game_choices',(select count(*) from rotation_contests.arena_choices where (stamp at time zone 'America/New_York')::date between first_et and today_et),
   'weekly_entries',(select count(*) from rotation_contests.fs_entries where week between first_et and today_et)
  ),
  'publisher',jsonb_build_object(
   'snapshot_count',(select count(*) from scope_comp.subscribers where day<=today_et),
   'latest',(select jsonb_build_object('day',day,'total',total) from scope_comp.subscribers where day<=today_et order by day desc limit 1)
  )
 ) into result;
 return result;
end $$;
revoke all on function public.scope_launch_analytics_v1(uuid) from public,anon,authenticated,service_role;
grant execute on function public.scope_launch_analytics_v1(uuid) to service_role;
commit;
