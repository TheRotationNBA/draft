# Sports Scorebook Studio
Five independent local workflows at `scope-scorebook.html?tool=basketball|football|scouting|recap|calls`.

- **Basketball Scorebook**: manually enter shot makes/misses, rebounds, assists, steals, blocks, turnovers and fouls per period and team/player alias. Calculate live local points, shooting and box-score totals. Remove entered events to correct mistakes.
- **Football Stat Log**: manually record pass attempts/completions, optional receiver credit, yards, interceptions, rushes, sacks, tackles and explicit scoring events across periods. Points only change when an explicit score event is recorded; pass/rush yards do not imply a score. This is not a full official statistical schema.
- **Weighted Scouting Rubric**: up to eight hypothetical criteria with ratings and weights 1–5, evidence notes, weighted mean and evidence coverage. No real player evaluation or rankings.
- **Postgame Recap Builder**: generate a transparent snapshot directly from the selected local manual scorebook and combine with user-authored context, observations and next look. Empty scorebooks are explicitly marked, no invented game narrative. Export exists separately from the score log.
- **Officiating Call Log**: up to 100 fictional observed call entries with period/clock, status and manual review notes; edit status and supporting notes. Not a rules engine, actual adjudication or complaint submission.

Five local recording aliases per side, 150 event ceiling per scorebook, editable aliases, no real personal data. Per-tool local persistence and explicit text exports; single-tool reset requires confirmation. No external data, live/official scores, network sync, real player grades, paid competition, prizes or wagers.

Tests: `node --test tests/scope-scorebook.test.cjs`; `CHROMIUM_PATH=/path/to/chromium python tests/scope-scorebook.browser.py`. Actual browser tests cover 390/1440, score arithmetic, football receiver credit, weighted rubric, recap derived from both scorebooks, call status/notes, exports and persistence.
