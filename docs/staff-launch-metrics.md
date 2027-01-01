# Staff launch metrics — staged capability

This is a **private administrator dashboard**, not a new public analytics collector. It extends the existing Media Studio sign-in/session and the existing aggregate metrics/export workflow. It does not change CAPTCHA, staff login, password reauthentication, publisher authentication, Auth providers, signup settings, event collection, billing, or any existing production table/row.

## Metric definitions

All periods are last 30 Eastern calendar days, including a partial current day.

- **Verified enrolled accounts:** current `auth.users` rows with confirmed email, nonanonymous, enabled enrollment in `scope_account_access`, excluding every account linked to a staff row. The period creation count filters Auth creation date for those current rows. Deleted accounts, past enrolments, and unconfirmed registrations are not included. The separately labeled confirmed nonstaff Auth count is not necessarily enrolled Full Scope signup count. These are account counts, not active users.
- **Reported browser-days, drafts, trades:** existing `rotation_private.metrics` client-reported counters. Browser counting attempts local same-day deduplication only; the aggregate RPC does not deduplicate or authenticate these event claims. Missing dates are not zero. These do not identify unique people, real sessions, or returning visitors.
- **Feature activity:** existing `scope_comp.events` rows (known event names only), deduplicated by existing browser-code/day/feature key. Browser-days are feature-day records; distinct codes and codes observed on ≥2 different calendar days are limited to these instrumented features. A code is not a person, can be shared or reset, and is not a site-wide return/retention measure. The backend never returns codes.
- **Engagement:** existing ranked daily results, game-center choices by timestamp, and weekly contest records by contest week. These are record counts, not people or conversions.
- **Subscriber evidence:** latest actual staff-entered `scope_comp.subscribers` snapshot (if recorded), labeled staff-reported. No snapshot is not zero subscribers. No claim of live Substack readership or subscription conversion.
- **Not measured:** site-wide unique/returning visitors, page views, sessions, conversion, retention, field Web Vitals. Do not infer them from these counters.

Historical event collection honors existing device opt-out, Do Not Track and Global Privacy Control; it is **not an opt-in visitor analytics system**. No new tracking script, cookie, identifier, beacon, endpoint for visitor events, or third-party analytics is added. If future audience measurement is considered, separately approve a minimal opt-in measurement design, purpose, retention, consent and opt-out, avoid cross-site or persistent identity tracking, and distinguish recorded events from people. Existing competition identities are not exported or repurposed into a new tracking identifier.

## Access control and deployment gate

The UI uses the existing in-memory staff session inside `control.js`; it does not expose the access token to the dashboard renderer. A separate staged Edge Function `scope-launch-analytics` accepts only `POST {"action":"summary"}`, validates bearer through Auth, checks the exact linked enabled admin staff row and email confirmation, then calls the service-role-only aggregate RPC. The actor is derived from the verified user, never a supplied request field. The SQL capability independently checks confirmed nonanonymous matching staff/admin and an explicit enrollment table.

The migration creates a new private entitlement table **empty by default**, RLS-enabled with no client grants; the function is explicitly revoked from PUBLIC, anon and authenticated, granted execute only to service_role. No current user is automatically enrolled. The owner must positively verify the **two exact John/Nick staff identities** and enroll only those two UUIDs as a database administrator, privately (do not write their UUIDs or emails into repository documentation). Other administrators added later are not automatically eligible. A disabled staff row or disabled entitlement denies access. Do not enroll ordinary fan accounts or editors. No raw emails, UUIDs, names, IP addresses, browser codes, tokens, league data, profiles or subscriber details appear in the output/export.

Staged files:
- `qa/scope-launch-analytics.sql`: additive migration candidate only; no production apply from this work.
- `qa/scope-launch-analytics-rollback.sql`: only drops new aggregate function/gate; preserve existing metrics, staff, Auth and account records.
- `qa/launch-dashboard-edge/index.ts` and `handler.mjs`: new isolated server function source. Set standard server-only Supabase environment variables; do not expose a service-role key to the client. Test gateway JWT compatibility and keep the mandatory independent Auth/user/staff validation in every case. No new public endpoint can call the aggregate RPC directly.
- `scope-launch-dashboard.js/css`: staff-only renderer, exact aggregate schema validation, responsive tables, aggregate CSV, explicit unavailability on failure; no synthetic data or fallback estimates. Existing Analytics tab remains available if the capability is not activated.

**Activation is a separate reviewed change:** inspect exact live schema/functions/roles and confirm no drift; run isolated tests; verify owner enrollment and ordinary/revoked denial; approve deploying the new edge function and migration; verify actual John/Nick staff sessions separately without sharing credentials; run public denial and admin aggregate smoke tests. Keep no-store headers and narrow CORS. Do not enable or modify public signup/SMTP/Auth as part of this deployment. Verify no personal data/identifiers in response, downloads, browser storage or logs. Rollback removes the new capability and explicit enrollment only; do not remove source data. Do not automatically apply any of these staged SQL files or deployment actions.

## Tests

```sh
node --test tests/scope-launch-dashboard.test.cjs
python tools/test-scope-launch-dashboard.py
# Disposable PostgreSQL 17 only, not production:
psql -v ON_ERROR_STOP=1 -f qa/scope-launch-analytics-fixture.sql
psql -v ON_ERROR_STOP=1 -f qa/scope-launch-analytics.sql
psql -v ON_ERROR_STOP=1 -f qa/scope-launch-analytics-test.sql
psql -v ON_ERROR_STOP=1 -f qa/scope-launch-analytics-rollback.sql
```

Browser fixture intercepts every external request and uses explicitly synthetic Auth, CAPTCHA callback and aggregates. It exercises the actual admin page, existing login/reauth controls, dashboard, export, mobile layouts, retry/unavailable state, and denied ordinary auth without a real staff session or CAPTCHA. No fixture counts are shipped to public UI. SQL tests validate anonymous and ordinary role denials, service-only execution, explicit staff enrollment, editor/revoked/nonstaff/unenrolled/anonymous denial, count semantics, period boundaries, suppression of raw identity fields and rollback in a disposable fixture. These are not real staff device UAT.

Official guidance: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Auth sessions](https://supabase.com/docs/guides/auth/sessions), [Edge Function authorization](https://supabase.com/docs/guides/functions/auth).
