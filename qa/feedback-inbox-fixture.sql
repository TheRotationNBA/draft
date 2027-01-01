-- Disposable fixture only. This does not reproduce unrelated Playbook tables.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema scope_playbook;
create table public.scope_staff(member uuid,enabled boolean,level text);
insert into public.scope_staff values ('11111111-1111-4111-8111-111111111111',true,'admin'),('22222222-2222-4222-8222-222222222222',true,'editor'),('33333333-3333-4333-8333-333333333333',false,'admin');
create table scope_playbook.inbox(
 id bigint generated always as identity primary key,actor text not null,kind text not null,title text not null,body text not null,consent boolean not null,
 status text not null default 'New',reply text not null default '',created timestamptz not null default now()
);
alter table scope_playbook.inbox enable row level security;
create policy fixture_service_inbox on scope_playbook.inbox for all to service_role using(true) with check(true);
grant usage on schema scope_playbook to service_role;
grant select,insert,update on scope_playbook.inbox to service_role;
grant usage,select on all sequences in schema scope_playbook to service_role;
grant select on public.scope_staff to service_role;
