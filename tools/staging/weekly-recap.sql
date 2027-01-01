-- STAGING ONLY. Do not apply to production or automatic migrations.
create schema if not exists scope_recap_private;
revoke all on schema scope_recap_private from public, anon, authenticated;
create table scope_recap_private.subscription (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1 check(revision>0),
 enabled boolean not null default false,
 consent_version text,
 consented_at timestamptz,
 revoked_at timestamptz,
 address_hmac text check(address_hmac ~ '^[0-9a-f]{64}$'),
 results boolean not null default false,
 challenges boolean not null default false,
 articles boolean not null default false,
 teams text[] not null default '{}' check(cardinality(teams)<=12),
 check(not enabled or (consent_version='weekly-recap-v1' and consented_at is not null and revoked_at is null and address_hmac is not null and (results or challenges or articles)))
);
create table scope_recap_private.outbox (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references scope_recap_private.subscription(owner_id) on delete cascade,
 week_start date not null,
 week_end date not null check(week_end=week_start+6),
 subscription_revision integer not null check(subscription_revision>0),
 expires_at timestamptz not null,
 state text not null default 'pending' check(state in ('pending','leased','accepted','retry','canceled','dead')),
 next_attempt timestamptz not null default now(),
 lease_until timestamptz,
 attempts integer not null default 0 check(attempts>=0),
 receipt text check(length(receipt)<=120),
 unique(owner_id,week_start)
);
create table scope_recap_private.unsubscribe (
 token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
 owner_id uuid not null references scope_recap_private.subscription(owner_id) on delete cascade,
 subscription_revision integer not null check(subscription_revision>0),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '365 days'),
 consumed_at timestamptz
);
create table scope_recap_private.daily_cap (
 eastern_day date primary key,
 reserved integer not null default 0 check(reserved>=0)
);
alter table scope_recap_private.subscription enable row level security;
alter table scope_recap_private.subscription force row level security;
alter table scope_recap_private.outbox enable row level security;
alter table scope_recap_private.outbox force row level security;
alter table scope_recap_private.unsubscribe enable row level security;
alter table scope_recap_private.unsubscribe force row level security;
alter table scope_recap_private.daily_cap enable row level security;
alter table scope_recap_private.daily_cap force row level security;
revoke all on all tables in schema scope_recap_private from public, anon, authenticated;
grant usage on schema scope_recap_private to service_role;
grant select,insert,update,delete on all tables in schema scope_recap_private to service_role;
-- No public/anon/authenticated grants or policies. A tightly scoped, server-only
-- bridge validates Auth JWT, existing approved-account row, confirmed address,
-- revision and ownership before service-role access. Never expose this schema.
-- Stage worker's atomic lease query in service-only transaction:
-- update scope_recap_private.outbox o set state='leased',lease_until=now()+interval '3 minutes',
--   attempts=o.attempts+1 from (select id from scope_recap_private.outbox
--     where (state in ('pending','retry') or (state='leased' and lease_until<now()))
--       and next_attempt<=now() and expires_at>now() and attempts<4
--     order by next_attempt,id for update skip locked limit 1) q
-- where o.id=q.id returning o.*;
-- Reserve daily quota atomically (Eastern calendar date) using
-- INSERT ... ON CONFLICT ... DO UPDATE ... WHERE reserved < verified_free_cap RETURNING reserved.
-- Revocation transaction: update subscription disabled, revoked_at, revision+1;
-- cancel pending/retry/leased rows; token hash consumed idempotently. Worker
-- rechecks subscription/address HMAC immediately before provider call.
