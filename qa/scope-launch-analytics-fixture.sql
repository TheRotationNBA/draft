-- Disposable PostgreSQL fixture only; no real identities.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema auth;
create schema rotation_private;
create schema rotation_contests;
create schema scope_comp;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean not null default false,created_at timestamptz not null default now());
create table public.scope_staff(member uuid,email text,enabled boolean,level text);
create table public.scope_account_access(user_id uuid,enabled boolean);
create table rotation_private.metrics(day date primary key,browsers int,drafts int,trades int);
create table rotation_contests.arena_choices(stamp timestamptz);
create table rotation_contests.fs_entries(week date);
create table scope_comp.results(day date);
create table scope_comp.events(actor text,day date,feature text,primary key(actor,day,feature));
create table scope_comp.subscribers(day date primary key,total int);
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values
 ('11111111-1111-4111-8111-111111111111','a@example.test',now(),false),
 ('22222222-2222-4222-8222-222222222222','b@example.test',now(),false),
 ('33333333-3333-4333-8333-333333333333','editor@example.test',now(),false),
 ('44444444-4444-4444-8444-444444444444','fan@example.test',now(),false),
 ('55555555-5555-4555-8555-555555555555','disabled@example.test',now(),false),
 ('66666666-6666-4666-8666-666666666666','unenrolled@example.test',now(),false),
 ('77777777-7777-4777-8777-777777777777','anon@example.test',now(),true),
 ('88888888-8888-4888-8888-888888888888','revoked@example.test',now(),false),
 ('99999999-9999-4999-8999-999999999999','unconfirmed@example.test',null,false),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','not-enrolled@example.test',now(),false);
insert into public.scope_staff values
 ('11111111-1111-4111-8111-111111111111','a@example.test',true,'admin'),
 ('22222222-2222-4222-8222-222222222222','b@example.test',true,'admin'),
 ('33333333-3333-4333-8333-333333333333','editor@example.test',true,'editor'),
 ('55555555-5555-4555-8555-555555555555','disabled@example.test',false,'admin'),
 ('66666666-6666-4666-8666-666666666666','unenrolled@example.test',true,'admin'),
 ('88888888-8888-4888-8888-888888888888','revoked@example.test',true,'admin'),
 ('77777777-7777-4777-8777-777777777777','anon@example.test',true,'admin');
insert into public.scope_account_access values
 ('44444444-4444-4444-8444-444444444444',true),
 ('99999999-9999-4999-8999-999999999999',true),
 ('77777777-7777-4777-8777-777777777777',true),
 ('11111111-1111-4111-8111-111111111111',true),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
insert into rotation_private.metrics values
 ((now() at time zone 'America/New_York')::date,3,2,1),
 ((now() at time zone 'America/New_York')::date-29,4,1,2),
 ((now() at time zone 'America/New_York')::date-30,100,100,100);
insert into scope_comp.events values
 ('private-code-a',(now() at time zone 'America/New_York')::date,'Competition Center'),
 ('private-code-a',(now() at time zone 'America/New_York')::date-1,'Competition Center'),
 ('private-code-a',(now() at time zone 'America/New_York')::date,'Daily Challenge'),
 ('private-code-b',(now() at time zone 'America/New_York')::date,'Daily Challenge'),
 ('private-code-b',(now() at time zone 'America/New_York')::date,'Private label'),
 ('private-code-c',(now() at time zone 'America/New_York')::date-30,'Competition Center');
insert into scope_comp.results values ((now() at time zone 'America/New_York')::date),((now() at time zone 'America/New_York')::date-30);
insert into rotation_contests.arena_choices values (now()),(now()-interval '40 days');
insert into rotation_contests.fs_entries values ((now() at time zone 'America/New_York')::date-7),((now() at time zone 'America/New_York')::date-40);
insert into scope_comp.subscribers values ((now() at time zone 'America/New_York')::date-1,12),((now() at time zone 'America/New_York')::date+1,1000);
