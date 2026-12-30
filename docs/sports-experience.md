# The Full Scope HQ rollout
- The Full Scope HQ provides team comparisons, same-season player comparisons, local depth-chart planning, Game Day, prospect watchlists, a source-backed Analysis Desk, and Nick's editorial destination.
- The dashboard uses browser-local follow/alert choices and read/unread state. It shows actual membership from the existing private fantasy manager RPC only when the browser already has a valid manager identity. It never prints or transmits that identity to Gemini. Fantasy recovery and profile access remain existing features.
- Browser dashboard alerts refresh upon opening, manual refresh, and while visible. The optional browser-notification toggle requires visitor consent and only reports new items while the dashboard is open. These are not email or background push. Reported headlines and published transactions are marked separately. Schedule preview is restricted to eight followed franchises to avoid excessive requests.
- Draft prospect rankings are the published Playbook board rather than an invented live ranking. Watchlists are local.
- Analysis cards calculate team comparisons and show reported player leaders. They are not AI-generated. The dated ChatGPT-assisted briefing is generated from the published ESPN snapshot, fact-checked and clearly attributed as AI assistance, not Nick's editorial writing. A genuine Gemini briefing appears only with an explicitly reviewed and published `ai-brief.json`.

## Private adult editorial workflow

The approved Gemini integration is an independent, private adult-only editorial workflow owned by John, not part of the public Full Scope website. Do not add a Gemini key or a public inference endpoint to this repository. Only dated, aggregate public team statistics may be submitted; never send member data or visitor prompts.

The private workflow uses a free-tier project, runs manually with one bounded request and no automatic retries, provides review-required output, and has no automatic access to publish to this website. An adult human editor must check the facts and edit finished content separately before publication. The public app's offline fixture tests use no credential and make no model request. The stats lookup is deterministic and the site remains available to all ages.

For API terms, see https://aistudio.google.com/docs/terms. Do not enable billing or use another model without checking free-tier eligibility. Background email/push alerts still require consent and secure subscriptions.

## Verification and outstanding work
- Unit tests cover alert classification/preferences, missing values, comparison season match, depth grouping, earned achievements, and briefing source-reference checks.
- Browser release checks cover the new destination interactions, responsive layout, live/fallback rosters, simulator features, fantasy membership fixture, and scores.
- Supabase advisor review found public SECURITY DEFINER function warnings for existing RPCs (including intentional public and manager-key-authenticated features), leaked-password protection warning, and unused indexes. Do not blindly revoke live RPC permissions or remove indexes. Review actual function authorization and test isolated authorized/unauthorized cases; consider the password feature within plan eligibility.
- No database schema, grants, credential or billing changes are made by this release.
