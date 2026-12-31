# The Full Scope HQ rollout
- The Full Scope HQ provides team comparisons, same-season player comparisons, local depth-chart planning, Game Day, prospect watchlists, a source-backed Analysis Desk, and Nick's editorial destination.
- The dashboard uses browser-local follow/alert choices and read/unread state. It shows actual membership from the existing private fantasy manager RPC only when the browser already has a valid manager identity. It never prints or transmits that identity to Gemini. Fantasy recovery and profile access remain existing features.
- Browser dashboard alerts refresh upon opening, manual refresh, and while visible. The optional browser-notification toggle requires visitor consent and only reports new items while the dashboard is open. These are not email or background push. Reported headlines and published transactions are marked separately. Schedule preview is restricted to eight followed franchises to avoid excessive requests.
- Draft prospect rankings are the published Playbook board rather than an invented live ranking. Watchlists are local.
- Analysis cards calculate team comparisons and show reported player leaders. They are not AI-generated. The dated ChatGPT-assisted briefing is generated from the published ESPN snapshot, fact-checked and clearly attributed as AI assistance, not Nick's editorial writing. A genuine Gemini briefing appears only with an explicitly reviewed and published `ai-brief.json`.

## Private adult editorial workflow

The approved Gemini integration is an independent, private adult-only editorial workflow owned by John, not part of the public Full Scope website. Do not add a Gemini key or a public inference endpoint to this repository. Only dated, aggregate public team statistics may be submitted; never send member data or visitor prompts.

The private workflow uses a free-tier project, runs on the approved daily 7:05 a.m. Eastern schedule or an authorized manual dispatch, makes at most one bounded request with no automatic retries, and has no automatic access to publish to this website. A temporary model-service outage can produce a clearly labeled statistics-only private review packet; it is not Gemini-generated analysis. Invalid credentials, inadequate source facts or invalid model output remain failures. An adult human editor must check the facts and edit finished content separately before publication. The public app's offline fixture tests use no credential and make no model request. The stats lookup is deterministic and the site remains available to all ages.

For API terms, see https://aistudio.google.com/docs/terms. Do not enable billing or use another model without checking free-tier eligibility. Background email/push alerts still require consent and secure subscriptions.

## Verification and outstanding work
- Unit tests cover alert classification/preferences, missing values, comparison season match, depth grouping, earned achievements, and briefing source-reference checks.
- Browser release checks cover the new destination interactions, responsive layout, live/fallback rosters, simulator features, fantasy membership fixture, and scores.
- Supabase advisor review found public SECURITY DEFINER function warnings for existing RPCs (including intentional public and manager-key-authenticated features), leaked-password protection warning, and unused indexes. Do not blindly revoke live RPC permissions or remove indexes. Review actual function authorization and test isolated authorized/unauthorized cases; consider the password feature within plan eligibility.
- No database schema, grants, credential or billing changes are made by this release.

## December 31, 2026 verification

- Full release checks on the enlarged legend card update passed, including NBA and NFL simulators, touch-friendly scroll controls, End Credit Takes, studio, fantasy lifecycle, and site navigation.
- Executed `tools/test-public-role-isolation.sql` against the production database using synthetic random locker keys. Anonymous and authenticated role denial, protected staff RPC denial, unrelated access-key denial, compare-and-swap conflict handling and authorized locker revision changes passed. All synthetic work rolled back.
- Executed `tools/our-gm-transaction-test.sql` against production with isolated synthetic NBA and NFL leagues. Creation, joining, draft turns, duplicate-pick rejection, commissioner permissions, trade review, waivers, lineup locks, period advancement and saved-history checks passed. Test league and locker counts were unchanged afterward. No real manager account or league was used.
- Read-only privilege inventory: all 25 ordinary/partitioned tables in `public`, `rotation_contests` and `rotation_private` have RLS enabled; no direct SELECT, INSERT, UPDATE or DELETE privileges for the anonymous/authenticated database roles were found in these schemas. This is not a complete application security audit or a test of real concurrent logins.
- The release workflow now includes all root HTML/CSS/JS/CJS/SVG and assets plus existing curated data, tests and tool paths; high-frequency feed snapshots continue using their dedicated ingestion checks. Offline data-ingestion tests are included.
- Keep the NBA payroll review hold while its source discrepancies remain unresolved. The most recent successful NBA refresh validated the five draft boards but retained the last verified payroll. The private editorial workflow separately completed its review-artifact pipeline.
- Remaining: human UAT across independent authenticated devices, review advisor warnings and optional password protection with the owner before changing access settings; reconcile NBA payroll against authoritative updates. No new billing, permissions or database changes were introduced.

## Independent-device fantasy verification — December 31

- `tools/test-our-gm-devices.py` runs the actual browser UI in separate 320/390/1440px contexts, with an intercepted, in-memory league RPC fixture. It passed four NBA managers and two NFL managers, commissioner-only actions, actual snake turns, automatic turn refresh, a foreground refresh while a manager has unfinished input, and encrypted account export, wrong-passphrase rejection and restore into a fresh context. These are automated simulated devices, not physical-device UAT or production-account/browser RPC sessions.
- Our GM now requests an immediate refresh when a tab returns to the foreground (including a restored browser page), prevents overlapping background requests, and signals authoritative stage/period/team changes while the visitor edits instead of replacing unfinished input. Users explicitly choose Refresh to reload their league.
- Production SQL transaction regression now exercises RPCs under both public API database roles (anonymous and authenticated); private clock fixtures run only as administrator. Both sports passed under both roles, with all synthetic league changes rolled back and existing league counts unchanged. No staff or real-user identities were accessed.
- The independent-browser test is part of the ongoing release suite. Public site design, colors and existing league rules remain unchanged.


## Public-page connection recovery — December 31

- The public static site now uses a network-first service worker for the already-visited football/home, basketball, sports HQ, studio, guide, standings, stats, support, playbook and draft duel pages. A public static shell can reopen when the origin is unavailable; previously loaded versioned scripts and assets are retained on a bounded, device-local basis.
- A cached-document marker complements browser connectivity status; this prevents reporting a saved-page delivery as live just because Wi-Fi is connected. Live scores/news and cloud/fantasy operations still need network access; locally saved simulator sessions remain local. Expect incomplete imagery or data if a visitor has not loaded the necessary resources before an interruption.
- Only explicit same-origin static public paths, safe UI route parameters (including the static account-management screen itself) and versioned public resources can be stored. Requests with authorization/API/range headers, API and staff routes, sensitive queries, external resources and private/no-store responses are excluded. No account records, league actions or private editorial data are cached. Cache quota failures do not block normal online navigation.
- Seven focused unit tests and the Playwright public-page interruption regression are included in release checks alongside the existing NBA offline draft/trade regression. Browser coverage is simulated, not physical-device validation.
