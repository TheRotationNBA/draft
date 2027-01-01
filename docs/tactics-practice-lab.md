# Sports Tactics Practice Lab
Four independent original tactical exercises: `scope-tactics.html?tool=screen|spacing|zone|assignment`.

- Pick-and-roll coverage explorer: same fictional ball screen, four phases, switch/drop/hedge defender trajectories and explanations. Different responsibilities, not outcome predictions.
- Off-ball spacing lab: choose baseline, flare or staggered action and one defender response. Compute closest defensive marker to the straight ball/cutter endpoint segment; if distance ≤22 diagram units, label obstructed. Actual geometric model, not real court distance or pass probability.
- Football route versus zone: select Cover 2 or Cover 3, five route concepts, left/right alignment and four phases; report whether the receiver's current position lies in idealized rectangles. Rectangles are intentionally simplified, gaps do not imply open receiver.
- Man assignment board: five receiver positions, seven available defenders (separate four-player rush assumed), one unique defender per receiver. Report missing/duplicate assignments, remaining defenders and generic role-fit discussion prompts. Multiple valid choices; no player grade.

Original SVG diagrams and fixed teaching scenarios, browser-local only. No copied plays, footage, real roster data, score prediction, wagering, prizes, or global ranking.

Concept sources:
- [NBA: Ball Screen Actions](https://www.nba.com/news/measuring-the-impact-of-ball-screens-with-aws-machine-learning)
- [Jr. NBA: Pick-and-Roll](https://jr.nba.com/pick-and-roll/)
- [NFL: Cover 3 responsibilities](https://www.nfl.com/news/new-orleans-saints-must-adjust-in-rematch-vs-seattle-seahawks-0ap2000000310552)
- [NFL: Cover 2 and split-safety concepts](https://fantasy-www.nfl.com/news/the-coverage-that-turned-the-seahawks-into-super-bowl-winners-and-is-taking-the-nfl-by-storm)

Tests: `node --test tests/scope-tactics.test.cjs` and `CHROMIUM_PATH=/path/to/chromium python tests/scope-tactics.browser.py`. Browser exercise tests all direct page controls, 390px/1440px, distinct path results, geometric checks, assignment uniqueness and local persistence.
