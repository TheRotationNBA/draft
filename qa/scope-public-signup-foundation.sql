-- Staged, disabled by default. Apply only after isolated tests and readiness review.
-- No grants to client roles; only Auth's own confirmed-email transition can enroll.
begin;
create schema scope_public_registration;
revoke all on schema scope_public_registration from public, anon, authenticated;
create table scope_public_registration.launch (
 singleton boolean primary key default true check (singleton),
 enabled boolean not null default false,
 opened_at timestamptz,
 check (not enabled or opened_at is not null)
);
alter table scope_public_registration.launch enable row level security;
revoke all on scope_public_registration.launch from public,anon,authenticated;
insert into scope_public_registration.launch(singleton,enabled) values(true,false);
create function scope_public_registration.enroll_verified() returns trigger
language plpgsql security definer set search_path='' as $$
declare started timestamptz;
begin
 if old.email_confirmed_at is not null or new.email_confirmed_at is null then return new; end if;
 select opened_at into started from scope_public_registration.launch where singleton and enabled;
 if started is null
    or new.created_at is null or new.created_at < started
    or new.invited_at is not null
    or new.is_anonymous is distinct from false
    or nullif(new.email,'') is null
    or nullif(new.encrypted_password,'') is null
    or new.raw_app_meta_data->>'provider' is distinct from 'email'
    or exists (select 1 from public.scope_staff where member=new.id) then return new; end if;
 -- Never overwrite revoked access or use client-editable user_metadata for authorization.
 insert into public.scope_account_access(user_id,enabled) values(new.id,true)
 on conflict(user_id) do nothing;
 return new;
end $$;
revoke all on function scope_public_registration.enroll_verified() from public,anon,authenticated;
create trigger scope_public_registration_confirm after update of email_confirmed_at on auth.users
 for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
 execute function scope_public_registration.enroll_verified();
commit;
