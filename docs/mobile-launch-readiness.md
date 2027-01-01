# Full Scope launch readiness: mobile speed, account pilot, and engagement

This checklist applies to the **public Full Scope build**, not the private Integrity project. It is intentionally read-only, repeatable and does not create accounts, send email, change Auth settings or add analytics scripts.

## 1. Account and physical-device pilot

**Launch gate remains OFF.** The previously verified Supabase project has email as the only enabled provider, requires email confirmation, and currently allows provider-level signup. The only two confirmed Auth users were linked to staff. A separate eligible fan identity and verified SMTP/recovery setup are still required. Public fan signup, email delivery, real login and account-level cross-device sync have not been verified. Do not repurpose staff, Our GM recovery codes, encrypted Universe/HQ codes or competition tokens.

Before enabling any public account feature:

- Owner signs into the exact Supabase project Authentication settings, verifies approved provider, legitimate custom SMTP sender/recovery and redirect allowlist, keeps email confirmation, reviews rate limits/abuse protection and confirms invite-only vs signup policy. Do not disable account protections as a test shortcut.
- Owner provisions a **separate legitimate non-staff pilot account** using a verified email address (Gmail only if the owner chooses that account and authorizes its use). Follow the tested account entitlement migration/rollback procedure and explicit enrollment. A Gmail pilot is blocked until this setup is verified; no email or sign-in attempted from this checklist.
- On two independent physical devices and distinct approved pilot accounts where needed, test sign-in, logout, expiration, unauthorized account, revoked entitlement, cross-account isolation, explicit local/cloud preview, restore/merge, stale revision rejection, reconnect and private recovery. Preserve each device's own state until an explicit restore choice. Never record passwords, private codes, tokens, email addresses or screenshots containing them in the QA report.
- For production-readiness evidence, verify the approved Auth callback/redirect and delivery of the owner's authorized test email; do not send unsolicited or public registration mail. Confirm no staff session automatically becomes a public fan session.

Relevant official guidance: [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords), [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## 2. Repeatable public-shell lab

Run from a checkout at a known commit:

```sh
python -m pip install playwright
python -m playwright install chromium
python tools/mobile-launch-budget.py --output /tmp/full-scope-mobile.json
python tools/mobile-launch-budget.py --repeat 3 --width 390 --output /tmp/full-scope-mobile-repeat.json
python tools/mobile-launch-budget.py --width 320 --routes home nba-draft nfl-draft --output /tmp/full-scope-320.json
```

The default samples Home, NBA Draft, NFL Draft, HQ, Start Here and the disabled account portal on a **390 × 844** CSS-pixel touch viewport, Chromium mobile emulation, 4× CPU, 1.6 Mbps down / 750 Kbps up, 150 ms added latency, with fresh private browser contexts, disabled HTTP cache/service workers and a controlled local static HTTP server that gzips text assets. Every external request is intercepted and aborted; no real scoreboard/advertising/publisher/SMTP/Auth traffic, account actions or live user data. Record only route label, measurements, aggregate counts and test environment, never URL query contents, identities, cookies, private storage, raw error traces or device fingerprint. The tool writes a local JSON file; it does not transmit telemetry. The branch-specific QA workflow uploads only its synthetic result artifact.

Proposed initial internal lab budgets (not a promise of live speed):

| Metric | Budget |
|---|---:|
| First Contentful Paint (FCP) | 3,000 ms |
| Latest observed lab Largest Contentful Paint (LCP) | 4,000 ms |
| Mobile shell ready | 6,500 ms |
| Early lab CLS | 0.100 |
| Compressed document transfer | 600 KiB |
| Compressed initial local transfer | 1,500 KiB |
| Synthetic More menu open and paint proxy | 800 ms |

Report misses rather than hiding them. Initial baseline runs are warning-only for budgets; functional failures still fail the script. After the team approves thresholds against a consistent repeated baseline, use `--strict` in release QA. Do not loosen a failed budget simply to obtain green checks. Repeat three or more times, use the same profile/runner and compare medians. Treat missing metrics as unobserved, not zero.

### What the measurements mean

- FCP/LCP/early CLS are measured in actual Chromium using browser timing APIs during a fixed lab window. The More-menu measure includes automation overhead and two frame waits; it is a synthetic interaction check, **not INP**. Long-task blocking indicator is not official Total Blocking Time. No warm-cache claim; interception intentionally disables cache. No full live-feed or CDN latency coverage.
- Local gzip is a controlled transfer model, not a measurement of GitHub Pages' CDN, TLS or mobile carrier. Blocked external images/feeds can change LCP/CLS and request mix. Device emulation is not actual device performance. CI host variance matters.
- Official field targets remain LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1, measured at the 75th percentile over real visits, split by device ([Google Web Vitals](https://web.dev/articles/vitals)). Lab budgets above are separate engineering guardrails.

## 3. Real-user task checklist (opt-in)

Ask approved testers to complete the following voluntarily on their own iPhone/Android and desktop. No screen recording by default. Record only device category, connection category, anonymous task outcome, elapsed time if they consent, and a non-sensitive problem description. Do not ask for login secrets or upload browser logs. Clear any local test-only data on the device after the test.

| Task | Pass criteria |
|---|---|
| Home | Header, live-report status, score/news, coverage cards and featured story visible; no clipping, misleading live state or duplicate stories |
| Mobile navigation | Home/Sports/Play/My HQ/More remains reachable above bottom safe area; physical taps and scroll work; no underlying control obscured |
| Search + resume | Find a team/player, save favorite, reopen local shortcut, clear recent history |
| NBA/NFL simulation | Start and complete a small draft/trade scenario; compare quick and advanced controls; no lost state on orientation change |
| Fantasy | Join only a disposable authorized test league; verify manager roles, lineup locks, refresh and saved history; never use a real member account without approval |
| Games and trivia | Complete one practice round, view personal badge/progress; do not claim competitive rankings for local counters |
| Film and editorial | Open verified source article, movie calendar, and original game; test subscribe link without submitting unless tester elects to |
| Notifications | Test opt-in/quiet settings; no hidden background send, no real messages in a fixture |
| Account | **Blocked** until owner completes step 1; use two independent approved devices/identities only |
| Resilience | Reopen visited public page offline, then reconnect; verify private account/league requests are never cached |

For each task use **pass / fail / blocked / not attempted** and optional timing with explicit consent. A synthetic test cannot replace a real physical-device result.

## 4. Engagement and field performance

**Actual visitor engagement and field Web Vitals are not yet observed in this review.** Do not call synthetic clicks real visitors or compute conversion/retention from simulated accounts. Existing local favorites, achievements and browser saves are device-owned, not independent audience analytics or proof of engagement.

If John/Nick later approve privacy-preserving measurement, first agree on the measurement question and minimal collection: anonymous aggregate counts of sessions/visits, first-task completion, repeat visits, newsletter link clicks, or successful public page navigation. Avoid persistent identifiers, fingerprinting, contact collection, cross-site tracking, private account identifiers or third-party analytics scripts by default. Document consent, retention, accuracy limits, opt-out/deletion and whether host/publisher may already provide appropriate aggregate counts. Obtain separate approval before adding any tracking or sharing data.

Suggested weekly review once legitimate data exists: aggregate visits, task attempts/completions, newsletter referral counts if actually available from Nick's approved publisher report, mobile performance distribution, and top reproducible failures. Distinguish **measured**, **estimated**, and **not observed**. Do not claim improvements until comparable real data exists.

## 5. Prioritization after a lab run

1. Resolve any functional or mobile hit/geometry failure first.
2. For slow LCP/FCP, inspect document transfer and largest assets; preserve artwork and existing accessibility while compressing or lazy-loading only validated noncritical resources.
3. For shell-ready or interaction delay, inspect long-task indicator and JavaScript parsing/execution before changing features.
4. For transfer budget misses, consider serving existing embedded artwork as versioned optimized assets, retaining the exact approved images and fallback behavior. Do not blindly remove media.
5. Retest the same profile and the full existing release suite; make a separate, reviewed change for any production optimization. No content, CSS, Auth, billing or production database change is made by this checklist/tool.
