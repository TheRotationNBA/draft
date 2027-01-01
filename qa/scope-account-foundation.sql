-- Candidate only: owner-approved invitation gate and account preference state.
-- Apply only after isolated role tests and Auth/SMTP activation review. No existing objects changed.
begin;
create table public.scope_account_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default true
);
alter table public.scope_account_access enable row level security;
revoke all on public.scope_account_access from public, anon, authenticated;
grant select on public.scope_account_access to authenticated;
create policy scope_account_access_own on public.scope_account_access for select to authenticated
 using ((select auth.uid())=user_id and (select auth.jwt()->>'is_anonymous')='false');
-- Do not turn a current staff identity into a public fan account by accident.
create function public.scope_account_enrollment_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.enabled and exists(select 1 from public.scope_staff s where s.member=new.user_id) then raise exception 'Staff identity cannot be enrolled into public account access' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function public.scope_account_enrollment_guard() from public,anon,authenticated;
create trigger scope_account_enrollment before insert or update on public.scope_account_access for each row execute function public.scope_account_enrollment_guard();
-- Explicit table enrollment is separate from staff and any self-service Auth registration.
create function public.scope_account_payload_valid(p jsonb) returns boolean
language plpgsql immutable security invoker set search_path='' as $$
declare d jsonb; pr jsonb; r jsonb; w jsonb; x jsonb; n jsonb; k text; qkey text;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>65536 then return false; end if;
 if not (p ?& array['version','profile','dashboard','favorites','reading','badges','notification']) or (p-array['version','profile','dashboard','favorites','reading','badges','notification'])<>'{}'::jsonb or p->'version'<>'1'::jsonb or jsonb_typeof(p->'profile') is distinct from 'string' or length(p->>'profile')>60 then return false; end if;
 -- Reject obvious secret-shaped strings regardless of which explicitly allowed field they appear in.
 if p::text ~* '(HQ-|UN-)[A-Za-z0-9_-]{30,}|[0-9a-f]{48,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.' then return false; end if;
 d=p->'dashboard';if jsonb_typeof(d) is distinct from 'object' or not (d ?& array['version','prefs','alerts','watches']) or (d-array['version','prefs','alerts','watches'])<>'{}'::jsonb or d->'version'<>'1'::jsonb then return false;end if;
 pr=d->'prefs';if jsonb_typeof(pr) is distinct from 'object' or not (pr ?& array['teams','players','ranks','sport']) or (pr-array['teams','players','ranks','sport'])<>'{}'::jsonb or coalesce(pr->>'sport','') not in ('NBA','NFL') then return false;end if;
 if jsonb_typeof(pr->'teams') is distinct from 'array' or jsonb_typeof(pr->'players') is distinct from 'array' then return false;end if;
 if jsonb_array_length(pr->'teams')>62 or jsonb_array_length(pr->'players')>80 then return false;end if;
 for x in select value from jsonb_array_elements(pr->'teams') loop if jsonb_typeof(x)<>'string' or x#>>'{}' !~ '^(NBA|NFL):[A-Z0-9]{2,4}$' then return false;end if;end loop;
 for x in select value from jsonb_array_elements(pr->'players') loop
  if jsonb_typeof(x)<>'object' or not(x ?& array['league','team','name','id']) or (x-array['league','team','name','id'])<>'{}'::jsonb or coalesce(x->>'league','') not in ('NBA','NFL') or coalesce(x->>'team','') !~ '^[A-Z0-9]{2,4}$' or jsonb_typeof(x->'name')<>'string' or length(x->>'name') not between 1 and 99 or jsonb_typeof(x->'id')<>'string' or x->>'id' !~ '^([0-9]{1,12})?$' then return false;end if;
 end loop;
 r=pr->'ranks';w=d->'watches';
 if jsonb_typeof(r) is distinct from 'object' or jsonb_typeof(w) is distinct from 'object' or not(r ?& array['NBA','NFL']) or not(w ?& array['NBA','NFL']) or (r-array['NBA','NFL'])<>'{}'::jsonb or (w-array['NBA','NFL'])<>'{}'::jsonb then return false;end if;
 foreach k in array array['NBA','NFL'] loop
  if jsonb_typeof(r->k) is distinct from 'array' or jsonb_typeof(w->k) is distinct from 'array' then return false;end if;
  if jsonb_array_length(r->k)>32 or jsonb_array_length(w->k)>100 then return false;end if;
  for x in select value from jsonb_array_elements(r->k) loop if jsonb_typeof(x)<>'string' or x#>>'{}' !~ '^[A-Z0-9]{2,4}$' then return false;end if;end loop;
  for x in select value from jsonb_array_elements(w->k) loop if jsonb_typeof(x)<>'string' or length(x#>>'{}') not between 1 and 100 then return false;end if;end loop;
 end loop;
 r=d->'alerts';if jsonb_typeof(r) is distinct from 'object' or not(r ?& array['trade','injury','game','news','seen']) or (r-array['trade','injury','game','news','seen'])<>'{}'::jsonb or r->'seen'<>'[]'::jsonb then return false;end if;
 foreach k in array array['trade','injury','game','news'] loop if jsonb_typeof(r->k)<>'boolean' then return false;end if;end loop;
 if jsonb_typeof(p->'favorites') is distinct from 'array' or jsonb_typeof(p->'badges') is distinct from 'array' then return false;end if;
 if jsonb_array_length(p->'favorites')>20 or jsonb_array_length(p->'badges')>10 then return false;end if;
 for x in select value from jsonb_array_elements(p->'favorites') loop
  if jsonb_typeof(x)<>'object' or not(x ?& array['kind','title','detail','href']) or (x-array['kind','title','detail','href'])<>'{}'::jsonb or coalesce(x->>'kind','') not in ('Player','Team','Movie','Article','Game','Game & feature') or jsonb_typeof(x->'title')<>'string' or length(x->>'title') not between 1 and 180 or jsonb_typeof(x->'detail')<>'string' or length(x->>'detail')>150 or jsonb_typeof(x->'href')<>'string' or length(x->>'href')>500 then return false;end if;
  if x->>'href' !~ '^\./(index|football|sports-center|sports-studio|scope-universe|features|playbook|stats|standings|draft-duel|support|fan-lab|gm-lab|movie-matchups|scope-passport|nick-debates|scope-account|scope-notifications|scope-fan-competition|scope-editorial-growth|start-here|daily-challenges)\.html([?#][A-Za-z0-9%_.~=&+?#-]+)?$'
     and x->>'href' !~* '^https://(movies\.disney\.com|www\.focusfeatures\.com)/[a-z0-9-]+/?$'
     and x->>'href'<>'https://www.lionsgate.com/'
     and x->>'href' !~* '^https://(www\.rottentomatoes\.com|static\.rottentomatoes\.com)/m/[a-z0-9_-]+/?$'
     and x->>'href' !~* '^https://(thefullscope\.substack\.com|endcredittakes\.substack\.com|www\.20thcenturystudios\.com|www\.universalpictures\.com|www\.paramount\.com|www\.universalpicturesathome\.com)/(p/[a-z0-9-]+|archive|subscribe|movies(/[a-z0-9-]+)?/?)$' then return false;end if;
  if x->>'href' ~* '[?&](token|secret|password|recovery|access_key|refresh_token|apikey|manager)=' then return false;end if;
  if x->>'href' ~ '[?&]daily=' and not (x->>'href' ~ '^\./football\.html\?' and regexp_count(x->>'href','[?&]daily=')=1 and x->>'href' ~ '[?&]daily=1([&#]|$)' and x->>'href' ~ '[?&]quotes=(NBA|NFL|Movies)([&#]|$)') then return false;end if;
  if strpos(x->>'href','?')>0 then
   for qkey in select split_part(pair,'=',1) from regexp_split_to_table(split_part(split_part(x->>'href','?',2),'#',1),'&') as pair loop
    if qkey not in ('view','sport','league','hub','competition','play','fantasy','quotes','movies','gm','team','name','id','day','game','stat','daily') then return false;end if;
   end loop;
  end if;
 end loop;
 for x in select value from jsonb_array_elements(p->'badges') loop if jsonb_typeof(x)<>'string' or x#>>'{}' not in ('First tip-off','First drive','Film buff','Full Scope explorer','On a roll','Bracket champion','Curator','Casting director','Front office','Fan forecaster') then return false;end if;end loop;
 r=p->'reading';if jsonb_typeof(r) is distinct from 'object' or not(r ?& array['sports','cinema']) or (r-array['sports','cinema'])<>'{}'::jsonb then return false;end if;
 foreach k in array array['sports','cinema'] loop
  if jsonb_typeof(r->k) is distinct from 'array' then return false;end if;if jsonb_array_length(r->k)>200 then return false;end if;
  for x in select value from jsonb_array_elements(r->k) loop if jsonb_typeof(x)<>'string' or x#>>'{}' !~ ('^https://' || case k when 'sports' then 'thefullscope' else 'endcredittakes' end || '\.substack\.com/p/[a-z0-9-]{1,150}$') then return false;end if;end loop;
 end loop;
 n=p->'notification';if jsonb_typeof(n) is distinct from 'object' or not(n ?& array['topics','quiet']) or (n-array['topics','quiet'])<>'{}'::jsonb then return false;end if;
 r=n->'topics';if jsonb_typeof(r) is distinct from 'object' or not(r ?& array['injury','trade','fantasy','challenge']) or (r-array['injury','trade','fantasy','challenge'])<>'{}'::jsonb then return false;end if;
 foreach k in array array['injury','trade','fantasy','challenge'] loop if jsonb_typeof(r->k)<>'boolean' then return false;end if;end loop;
 r=n->'quiet';if jsonb_typeof(r) is distinct from 'object' or not(r ?& array['enabled','start','end']) or (r-array['enabled','start','end'])<>'{}'::jsonb or jsonb_typeof(r->'enabled')<>'boolean' or coalesce(r->>'start','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(r->>'end','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return false;end if;
 return true;
exception when others then return false;
end $$;
revoke all on function public.scope_account_payload_valid(jsonb) from public,anon,authenticated;
grant execute on function public.scope_account_payload_valid(jsonb) to authenticated;
create table public.scope_account_state(
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null check(revision between 1 and 2147483646),
 payload jsonb not null check(public.scope_account_payload_valid(payload)),
 updated_at timestamptz not null default now()
);
alter table public.scope_account_state enable row level security;
revoke all on public.scope_account_state from public,anon,authenticated;
grant select on public.scope_account_state to authenticated;
grant insert(user_id,revision,payload),update(revision,payload) on public.scope_account_state to authenticated;
create policy scope_account_read on public.scope_account_state for select to authenticated using (
 (select auth.uid())=user_id and (select auth.jwt()->>'is_anonymous')='false' and exists(select 1 from public.scope_account_access a where a.user_id=(select auth.uid()) and a.enabled)
);
create policy scope_account_insert on public.scope_account_state for insert to authenticated with check (
 (select auth.uid())=user_id and (select auth.jwt()->>'is_anonymous')='false' and revision=1 and exists(select 1 from public.scope_account_access a where a.user_id=(select auth.uid()) and a.enabled)
);
create policy scope_account_update on public.scope_account_state for update to authenticated using (
 (select auth.uid())=user_id and (select auth.jwt()->>'is_anonymous')='false' and exists(select 1 from public.scope_account_access a where a.user_id=(select auth.uid()) and a.enabled)
) with check (
 (select auth.uid())=user_id and (select auth.jwt()->>'is_anonymous')='false' and exists(select 1 from public.scope_account_access a where a.user_id=(select auth.uid()) and a.enabled)
);
create function public.scope_account_revision_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.user_id is distinct from old.user_id or new.revision<>old.revision+1 then raise exception 'Cloud revision changed' using errcode='40001'; end if;
 new.updated_at=now();return new;
end $$;
revoke all on function public.scope_account_revision_guard() from public,anon,authenticated;
create trigger scope_account_revision before update on public.scope_account_state for each row execute function public.scope_account_revision_guard();
commit;
