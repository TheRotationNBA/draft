-- Isolated PostgreSQL test database only. No production connection or records.
create role anon nologin;
create role authenticated nologin;
create schema rotation_contests;
create table rotation_contests.arena_games(id text primary key,s text,tip timestamptz,a text,b text,sa int,sb int,phase text,detail text,checked timestamptz);
create table rotation_contests.arena_choices(gm text not null,kind text not null,ref text not null,choice text,stamp timestamptz default now(),primary key(gm,kind,ref));
create table rotation_contests.grade_names(sport text not null,kind text not null,item text not null,primary key(sport,kind,item));
create table rotation_contests.fan_cards(id uuid primary key default gen_random_uuid(),manager text not null,sport text not null,kind text not null,items jsonb not null,stamp timestamptz default now(),removed boolean default false);
create table rotation_contests.fan_marks(card uuid not null references rotation_contests.fan_cards(id),manager text not null,mark int,primary key(card,manager));
create table rotation_contests.results(league text not null,identity_hash text not null,score smallint not null,played timestamptz not null,primary key(league,identity_hash));
create table rotation_contests.rounds(sport text not null,week date not null,room text not null,gm text not null,pts int,primary key(sport,week,room,gm));
insert into rotation_contests.grade_names values('NBA','team','BOS'),('NBA','draft','Fixture Prospect'),('NFL','team','DAL'),('NFL','draft','Fixture Prospect');
alter table rotation_contests.arena_games enable row level security;
alter table rotation_contests.arena_choices enable row level security;
alter table rotation_contests.grade_names enable row level security;
alter table rotation_contests.fan_cards enable row level security;
alter table rotation_contests.fan_marks enable row level security;
alter table rotation_contests.results enable row level security;
alter table rotation_contests.rounds enable row level security;
