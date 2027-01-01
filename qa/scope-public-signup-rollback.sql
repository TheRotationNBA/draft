-- Disable enrollment and remove ONLY this new launch mechanism; preserve users/access and their preferences.
begin;
drop trigger if exists scope_public_registration_confirm on auth.users;
drop function if exists scope_public_registration.enroll_verified();
drop table if exists scope_public_registration.launch;
drop schema if exists scope_public_registration;
commit;
