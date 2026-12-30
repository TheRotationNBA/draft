# Full Scope Studio — launch notes

The approved home screen, navigation and original features are unchanged; a Studio link is added to HQ and the home shortcuts. New destinations share the existing brand, existing original approved photographic backgrounds, team marks and published data.

- Prime Time: real date-specific scores, ESPN summary with reported cumulative period scores, leader and injury records when supplied, season-snapshot comparison, game picks.
- Playoff Machine: one selected outcome per reported upcoming game; both records update. No fabricated games, official tiebreakers, automatic qualification or model probabilities. NFL standings show conference ranking only, not division-winner seeding. Use existing hypothetical tournament for paths.
- Draft Command Center: dated current and prior published boards, movement and local watch list; roster needs route to existing War Room and simulator. Do not interpret unchanged ranks as a verified current-day consensus.
- Trade Deadline Live: dated published wire, team/search filtering and roster links. Not a real-time rumor feed or cap compliance determination.
- Rivalry Center: reported current regular-season schedule head-to-head and curated championship archive; What If Lab calculates a one-final alternate outcome.
- Prediction Tracker: local pregame picks, verified final scores only; pending when unavailable; no betting, money, identity or public leaderboard. No claim that anyone else's predictions exist.
- Franchise Lab: editable local plans, savings and JSON export, real existing simulation links. Custom divisions and names are hypothetical planning inputs, not live league administration.
- Sports Network: links to actual published Nick content and existing media studio. No fabricated podcast, interview, quote or publication.
- Fan Universe: local follows, rivalry and real competition/achievement/award links. No invented Hall of Fame members or new public posting endpoint.
- Share Studio: downloadable original branded canvas comparison graphic. No automatic social posting.
- Personal: existing follow preferences and dashboard entry, optional encrypted sync; original default homepage stays fixed.
- Security: new features use only bounded public data reads and browser-local storage; no new credentials, database roles, membership, model endpoints, billing, email or push.
- Verification: deterministic unit tests, fixture-based desktop/mobile browser tests including original release suite. Production data can be delayed or unavailable; label it instead of substituting synthetic results.

Outstanding independent work: confirm actual source failures before modifying NBA ingestion or private Gemini integration; inspect Supabase authorized/unauthorized RPC behavior with appropriate test accounts; real multiplayer UAT; permissioned email/push and custom domain if separately supplied. No hidden production data rewrite or fabricated user activity.

## Dynasty and playoff expansion — December 30
- The team-level simulator runs 1–6 fully synthetic seasons on a complete current league snapshot; strategies have contrasting current-season and next-season effects. A chosen seed and source snapshot reproduce results. Real franchises, not real future schedules or player-level contract transactions. Complete NBA (82 games per team) or NFL (17 games per team) synthetic schedule, NBA Play-In and best-of-seven postseason, NFL division leaders, wild cards, top-seed byes and divisional reseeding. Simulated outcomes only. Save the setup locally or export results as JSON.
- Scenario postseason zones distinguish NBA direct-playoff and Play-In positions, and NFL provisional division leaders and wild cards. Equal records are marked and displayed alphabetically; official multi-team tiebreaks and clinching calculations are explicitly not implemented. Official structural rule references: https://www.nba.com/news/nba-play-in-tournament and https://www.nfl.com/standings/tie-breaking-procedures. Synthetic schedules do not claim official league home/away assignments.
- Unit tests check game totals, six divisional games per NFL team, league win/loss conservation, reproducibility, championship brackets, incomplete source rejection and provisional seeds. Browser regression checks both sports, desktop and mobile, local setup and JSON export.
