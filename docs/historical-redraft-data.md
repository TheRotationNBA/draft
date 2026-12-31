# Historical Redraft data and scoring (December 31, 2026)

## Coverage

- NBA: 43 contiguous classes, 1984–2026. The 1984–1988 pools include the first 30 original selections and up to 30 later selections with high career output. The 1989–2025 pools include every selection present in the NBA Stats historical source. The 2026 class includes all 60 official picks.
- NFL: 47 contiguous classes, 1980–2026. Each pool contains all first-round picks and up to 30 additional later-round career standouts. All previous Playbook selections remain eligible. The 2026 class includes every one of the 257 picks.
- 90 classes and 5,547 playable selections. NBA pool sizes 54–60; NFL 55–62 for 1980–2025 and 257 for 2026. Current players' careers are incomplete, and both 2026 leagues explicitly use draft-day practice scoring rather than pretend career outcomes. Original selecting team codes come from source data (not current teams, and historic franchise labels may differ). NBA positions are intentionally omitted when not present in the imported records; the existing legacy positions are retained. NFL positions come from the NFL dataset.

## Sources and verification

- Official reference: [NBA all-time draft history](https://www.nba.com/news/history-draft); 1984–2026 #1 selections were checked against the official year index.
- NBA 1989–2025: Chester Ismay, [draft-potential-by-team](https://github.com/ismayc/draft-potential-by-team), MIT, commit [cd244b7](https://github.com/ismayc/draft-potential-by-team/tree/cd244b77e98ee387549d8217ed0ba6e40f9046e5). Draft identity, overall pick and original selecting team are NBA Stats DraftHistory data via nba_api; career aggregates (Win Shares, VORP, games) are sourced through their documented Basketball-Reference draft export. [Source notes](https://github.com/ismayc/draft-potential-by-team/blob/main/DATA_SOURCES.md).
- NBA 1984–1988: Kashav Madan, [nbadrafts](https://github.com/kshvmdn/nbadrafts), MIT, commit [72f222f](https://github.com/kshvmdn/nbadrafts/tree/72f222f2a4c2bba1c51d541baa29a23db3df9c46). Year-specific records and career totals. Verified #1 identity with NBA history.
- NFL: [nflverse-data draft picks](https://github.com/nflverse/nflverse-data/releases/tag/draft_picks), courtesy of Pro Football Reference, [dataset documentation](https://nflreadr.nflverse.com/reference/load_draft_picks.html). The repository declares [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Factual draft rows are filtered, names/teams/positions selected, and game scores derived. Source file: [draft_picks.csv](https://github.com/nflverse/nflverse-data/releases/download/draft_picks/draft_picks.csv). Official corroboration: [NFL Play Football #1 selections](https://playfootball.nfl.com/news-events/news-and-features/where-every-number-one-nfl-draft-pick-went-to-high-school/), [Pro Football Hall of Fame year-by-year archive](https://www.profootballhof.com/football-history/nfl-draft-history/), including [2024](https://www.profootballhof.com/football-history/nfl-draft-history/2010/2024) and [2025](https://www.profootballhof.com/football-history/nfl-draft-history/2000/2025).
- Checked all 90 #1 player names against official historical references, and verified all 2,155 NBA draft/career joins (1989–2025) match normalized source names and original picks. Validated all imported records have unique picks per class, valid names/team codes, finite scores; in-game names are unique. The previous 2017 Chris Godwin pick number was corrected from #74 to #84, confirmed by the [Buccaneers' original draft announcement](https://www.buccaneers.com/news/buccaneers-draft-chris-godwin-in-round-3-18796715). Existing saved name keys (including accented/punctuated variants and Jimmy Butler) preserved.
- NBA 2026: [completed NBA draft board](https://www.nba.com/draft/2026/draft-board), [official selections 1–60](https://www.nba.com/news/2026-nba-draft-order), [public NBA content board endpoint](https://content-api-prod.nba.com/public/1/leagues/nba/draft/2026/board). The completed status, both 30-pick rounds, names, original teams, positions, unique picks and #1 AJ Dybantsa were validated. NFL 2026 (all 257 rows from the same nflverse snapshot) #1 Fernando Mendoza verified with the [Hall of Fame 2026 archive](https://www.profootballhof.com/football-history/nfl-draft-history/1990/2026).
- NFL and NBA archives checked December 31, 2026. Career numbers are the source snapshots, not updated during a game; not claims of a completed career or official player ratings.

## Game-only score

For each class, compute a nonnegative career volume proxy using available source statistics. NBA: Win Shares + 0.25 × max(0,VORP) + 0.015 × games, floored at zero. NFL: weighted Approximate Value + 0.12 × games + 5 × first-team All-Pro selections + 2 × Pro Bowls + 20 if Hall of Fame. For modeling only, missing numeric components contribute zero; no actual games/statistics are fabricated. Normalize to the full class maximum: 50 + round(50 × sqrt(player metric / class max)), or 50 if no positive metric. This produces scores of 50–100 **within that draft class**; it is a game mechanic, favors high career totals, cannot be used as an official ranking or future prediction, and newer classes have limited data. CPU selects the highest modeled score remaining. For 2026 only, all 60 NBA / 257 NFL real selections are playable as draft-day practice. No complete career score exists yet. The game uses `100 − round(50 × (pick−1)/(maximum pick−1))`; CPU follows original draft order. These values are a draft-position proxy, not rookie-performance grades. The practice interface and result both state this. Search reaches the full class, and the list displays 40 entries at a time with a Show more players button. Nothing updates the current roster/payroll simulator.

## Input snapshot checksums (SHA-256)

- NBA draft history `4fa080b1f4ccf64bf1cf554364677c6d6519611342ae994b996489cd53e00103`
- NBA career draft scores `ddb71b116654eb865cae4972b0a732766a181bb544efe68f134639734c5b651d`
- NBA 1984 `5659ed46eddce27037ad9b3976cbd9a8914d8a60af322dd2cb996e76b2216759`
- NBA 1985 `7f3b6083de7062cd9f99f8b1521183f2aca94aa60276ee2c6cb8f6412bae0ae2`
- NBA 1986 `8e01e98bacdfdbec2b4cae111a7dc4d7fdff048fdf0525624fc000f4f4cb90b4`
- NBA 1987 `2ee1e58c72a4517b871c52e13251162a4138a7f637d36a8122fd89dd6d3419bf`
- NBA 1988 `b9c15d280a1e58a5811ed2f4174c99cd0cdc8eb1972018a7633ca53c081cf330`
- NFL `5c14e772e24249184e4d7656390f8c192ee0a9a0f2f9171b7927b199e36786e1`

## License notices

MIT License

Copyright (c) 2026 Chester Ismay

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
---
The MIT License (MIT)

Copyright (c) 2016 Kashav Madan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

