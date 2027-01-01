# Sports Literacy Lab (five distinct public learning tools)

All five are standalone learning activities, not the existing trivia bank, Coach Lab play diagrams / shot maps / drive tracker, live Stats Center, comparison, fantasy or trade simulator. Every scenario is original and fictional. There is no wagering, odds, entry fee, prize, or global rank. Local practice completion and edited worksheets use only `scopeSportsLiteracyV1`.

- `sports-literacy-lab.html?view=nba-clock`: scoreboard operator solves eight event-driven NBA game/shot-clock/possession transitions, with numeric input, per-field feedback and rule explanation.
- `?view=nfl-clock`: seven original NFL clock-control situations, including 40/25-second play clocks, boundary restart windows, charged timeouts and a two-minute warning.
- `?view=nba-box`: editable two-shooter arithmetic worksheet, exact points reconstruction, FG%, eFG%, TS%, FT%, free estimation fields with validation, zero-denominator handling and interpretive explanations.
- `?view=nfl-box`: editable quarterback and team-context worksheet, completion%, gross yards/attempt, TD%, INT%, sack-adjusted one-passer team net yards, team third-down conversion%; no quarterback ranking or live data.
- `?view=catch`: seven fictional catch evidence boards using the 2026 pro rules, with evidence tri-state elements, explicit exception/missing-evidence handling and reasoned feedback.

## Verified primary sources (reviewed Dec 31, 2026)

- [NBA Rule 7](https://official.nba.com/rule-no-7-24-second-clock/) sections II and IV: shot release/rim, no reset on defensive out-of-bounds or no-rim miss, 24 on ordinary new possession, 14 on qualifying offensive recovery, frontcourt defensive violation max(14, remaining), inactive clock for short-period new possession.
- [NBA Rule 5](https://official.nba.com/rule-no-5-scoring-and-timing/) sections I and V: point values and late game-clock stoppage.
- [NBA Stats glossary](https://www.nba.com/stats/help/glossary): official FG%, eFG%, TS% and free throw definitions. Formulas implemented, not reproduced explanatory text.
- [NFL Football Operations 2026 official rulebook](https://operations.nfl.com/rules-officiating/2026-nfl-rulebook), [full published PDF](https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf): Rule 4 §§3–6 (PDF physical pages 18–21) and Rule 8 §1 Articles 3–4, special notes (physical pages 37–38). The ordinary catch model intentionally returns review for exceptions/unknown evidence.
- [NFL 2026 Record & Fact Book](https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2026/2026-Record-and-Fact-Book.pdf), [NFL Football Operations terms](https://operations.nfl.com/rules-officiating/nfl-football-basics/football-terms), [NFL club media guide gross/net distinction](https://static.www.nfl.com/league/apps/league-site/media-guides/2025/GB.pdf#page=104): rate columns and passing context. No actual player rows copied. NFL examples assume one passer each for a simplified net passing total.

Tests: `node --test tests/sports-literacy.test.cjs` and isolated Chromium `node tests/sports-literacy.browser.cjs`. No external fetches are needed; official links open only when selected.
