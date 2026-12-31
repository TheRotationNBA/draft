# Notification Center — background push staging contract (disabled)
The live-ready center is a device-local, foreground inbox. Every category defaults off. New alerts refresh only while its page is visible, with a two-minute interval and manual refresh. Quiet hours suppress foreground new-alert announcements, not collection. Public rows (report-only headlines and dated transaction snapshot) are held on-device for 21 days. Fantasy manager token and existing competition token are used only by existing read-only service calls after explicit topic opt-in; rows and read status remain in page memory. First refresh establishes a baseline without an announcement. The owner may revoke all topics, clear this inbox and turn off the older dashboard browser-alert switch. No email, OS notification or background push is sent by this center. The previous weekly performance report remains a manual/downloadable report.

## Staging-only device registration & RLS
Do not run this design against production. The planned account flow must first supply genuine authenticated Supabase `auth.uid()` and verified owner sessions. Existing browser-local fantasy/competition recovery tokens are **not** Supabase Auth users and cannot be mapped or copied without a separate verified enrollment. Hosted GitHub Pages cannot hold VAPID private keys or service credentials. Use existing free-tier services only if quotas, source-data display rights and provider compatibility are verified without enabling billing.

Suggested schema for staging review (not applied; SQL has not been tested against a database):
```sql
create schema if not exists scope_notify_private;
revoke all on schema scope_notify_private from public, anon, authenticated;
create table scope_notify_private.device (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  consent_version text not null,
  consented_at timestamptz not null,
  revoked_at timestamptz,
  enabled boolean not null default false,
  injury boolean not null default false,
  trade boolean not null default false,
  fantasy boolean not null default false,
  challenge boolean not null default false,
  quiet_enabled boolean not null default false,
  quiet_start time not null default '22:00',
  quiet_end time not null default '07:00',
  time_zone text not null,
  endpoint_hmac text unique,
  endpoint_ciphertext bytea,
  p256dh_ciphertext bytea,
  auth_ciphertext bytea,
  unique(owner_id, device_id),
  check(not quiet_enabled or quiet_start <> quiet_end),
  check(not enabled or (revoked_at is null and endpoint_hmac is not null
    and endpoint_ciphertext is not null and p256dh_ciphertext is not null
    and auth_ciphertext is not null))
);
alter table scope_notify_private.device enable row level security;
alter table scope_notify_private.device force row level security;
create table scope_notify_private.outbox (
  id uuid primary key default gen_random_uuid(),
  device_record uuid not null references scope_notify_private.device(id) on delete cascade,
  topic text not null check(topic in ('injury','trade','fantasy','challenge')),
  event_key text not null,
  neutral_payload jsonb not null,
  source_at timestamptz,
  expires_at timestamptz not null,
  next_attempt timestamptz not null default now(),
  lease_until timestamptz,
  attempts int not null default 0 check(attempts >= 0),
  state text not null default 'pending' check(state in ('pending','leased','accepted','retry','canceled','dead')),
  unique(device_record,topic,event_key)
);
alter table scope_notify_private.outbox enable row level security;
alter table scope_notify_private.outbox force row level security;
revoke all on all tables in schema scope_notify_private from public, anon, authenticated;
-- No anon/authenticated policies or grants. Only tightly scoped authenticated
-- Edge RPCs access via server credentials after validating JWT and auth owner.
-- Grant exact private schema/table permissions solely to the deployed worker's
-- authorized service role after staged privilege review.
```
No raw browser or recovery tokens in DB, analytics, logs or cloud preference exports. Phase 1 is settings-only sync with explicit preview; OS permission remains per device. Edge service validates a Supabase JWT, derives owner from JWT (never caller-supplied owner), validates allowed device ID and bounded fields; no direct public table access. Consent UI needs separate opt-in, exact categories, quiet times, privacy disclosure and revocation. Browser must request Notification permission only via explicit visitor click, then create a PushManager subscription with applicationServerKey (public VAPID key). Server validates allowed HTTPS push endpoint and subscription key shape/size, encrypts endpoint and subscription keys with server-side key not available to site clients, HMAC endpoint for dedup; no arbitrary URL fetch (restrict to browser push service endpoints, block SSRF). Never automatically enable push on account login or preference transfer. Revoke device server row and clear endpoint; browser unsubscribes independently. Global account revoke removes every device and cancels pending leases.

## Worker
Default `SCOPE_WEB_PUSH_ENABLED=false`; no scheduler or signing keys deployed. Separate scheduler validates a server-only secret and uses bounded atomic `FOR UPDATE SKIP LOCKED` leases; recheck consent and category, device revoked status and quiet times in validated IANA device time zone immediately before send. Enforce TTL, capped retries/backoff, and per-device rate caps; dedup by stable canonical source event/version and device/topic; suppress baseline old events. For sports ingestion use source-verified dated records, distinguish public reports from confirmed news, no inferred outage event. Fantasy/challenge must have explicit owner-to-existing-membership verification and server authorization before private event generation; do not expose league titles or member names in notification body/lock screen (use neutral "You have a fantasy alert" and safe internal destination). Use VAPID library only server-side; 404/410 disables invalid endpoint, 429 backoff, permanent failures stop. Mark provider acceptance, not delivery; browser display receipt is not guaranteed. Never send if config or consent verification fails. Browser service-worker push handler and notification click routing must be authenticated in deployment and validated against fixed internal destination allowlist; no arbitrary external navigation, no sensitive payload or user identity. Retry can duplicate if provider does not support idempotency; use stable notification tag and worker dedup and never claim exactly once.
 
## Staging acceptance before enable
- Auth RLS: anon and foreign owner cannot read/write device or outbox. Forged identity/device rejected. New device has all topics false. Explicit permission denial never enrolls. Preference transfer does not transfer OS permission. Revocation blocks queued send before provider invocation; cross-device revoke and expired token tested.
- Source/queue: deterministic source dates and no fabricated challenge/injury; replay baseline, same event, missing feeds, duplicate/collision, lease concurrency, expired events, stale permission, quiet windows (cross-midnight/timezone/DST) and provider failure/backoff.
- Endpoint security: trusted HTTPS service validation, SSRF/ciphertext/key expiry, no raw secrets or account recovery token exposure, worker-only key permissions. Separate staging with synthetic endpoints and mock transports; no real visitor send without approved sender and explicit test consent. Free quotas and no enabled billing verified.
- Existing on-device behavior tested synthetically: opt-in, privacy, dedup, read marks, quiet-hours predicate, source safety, no initial foreground alert announcement, no private rows persisted, clear/revoke, no source fetch while all topics off.
