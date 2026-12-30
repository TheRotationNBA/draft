# The Full Scope HQ rollout
- The Full Scope HQ provides team comparisons, same-season player comparisons, local depth-chart planning, Game Day, prospect watchlists, a source-backed Analysis Desk, and Nick's editorial destination.
- The dashboard uses browser-local follow/alert choices and read/unread state. It shows actual membership from the existing private fantasy manager RPC only when the browser already has a valid manager identity. It never prints or transmits that identity to Gemini. Fantasy recovery and profile access remain existing features.
- Browser dashboard alerts refresh upon opening, manual refresh, and while visible. The optional browser-notification toggle requires visitor consent and only reports new items while the dashboard is open. These are not email or background push. Reported headlines and published transactions are marked separately. Schedule preview is restricted to eight followed franchises to avoid excessive requests.
- Draft prospect rankings are the published Playbook board rather than an invented live ranking. Watchlists are local.
- Analysis cards calculate team comparisons and show reported player leaders. They are not AI-generated. The dated ChatGPT-assisted briefing is generated from the published ESPN snapshot, fact-checked and clearly attributed as AI assistance, not Nick's editorial writing. A genuine Gemini briefing appears only with an explicitly reviewed and published `ai-brief.json`.

## Gemini: optional free-tier activation
1. Use Google AI Studio (https://aistudio.google.com/apikey) to verify free API eligibility on the intended account and create a dedicated API key. Do not enable billing for the free-only rollout. Workspace Gemini access does not itself supply an API key.
2. Store the key as the repository's GitHub Actions secret `GEMINI_API_KEY`, not in source, browser code, or chat. Optional repository variable `GEMINI_MODEL` must identify an eligible model. Confirm quotas and current availability on https://ai.google.dev/gemini-api/docs/pricing and https://ai.google.dev/gemini-api/docs/rate-limits.
3. Manually run **Prepare Gemini sports briefing (manual)**. With no secret, it deliberately makes no request. With a key, it makes at most one bounded model request; no automatic retry, no public inference endpoint, no schedule, no personal data.
4. Download the review artifact, verify all statements against the provided source facts, confirm source date is suitable, and publish a reviewed copy with status `published` to `ai-brief.json` via tested release. Never imply that mock outputs or a generated artifact have been published.
5. Before enabling per-visitor AI or automated generation, review model terms, quota, data use, abuse protection, and explicit budget. Background email/push alerts also require consent and secure subscriptions.

## Verification and outstanding work
- Unit tests cover alert classification/preferences, missing values, comparison season match, depth grouping, earned achievements, and briefing source-reference checks.
- Browser release checks cover the new destination interactions, responsive layout, live/fallback rosters, simulator features, fantasy membership fixture, and scores.
- Supabase advisor review found public SECURITY DEFINER function warnings for existing RPCs (including intentional public and manager-key-authenticated features), leaked-password protection warning, and unused indexes. Do not blindly revoke live RPC permissions or remove indexes. Review actual function authorization and test isolated authorized/unauthorized cases; consider the password feature within plan eligibility.
- No database schema, grants, credential or billing changes are made by this release.
