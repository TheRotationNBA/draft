# Sports Mini-Game Studio
Eleven separate original local arcade mechanics at `scope-mini-games.html?game=basketball|football|soccer|hockey|volleyball|baseball|tennis|bowling|curling|relay|formation`.

1. Basketball Release — optional moving meter or untimed manual increments; release at 45–55, up to five attempts.
2. Football Route Maze — cardinal moves in a 5×5 obstacle grid; reach end within 18 moves, fewer moves improve personal best.
3. Soccer Gate Pass — lane and slope, three geometric line/gate intersections per round; three rounds.
4. Hockey Bank Shot — select slope, reflect at walls and land within target tolerance with at least one bank; three rounds.
5. Volleyball Open Zone — select unoccupied target tile in changing layouts; five placement choices.
6. Baseball Advance or Hold — compare explicit distance/speed runner time against throw time; ties favor Hold; five cases.
7. Tennis Rally Budget — allocate finite energy by shot pressure requirements, with energy recovery; five turns.
8. Bowling Pin Puzzle — choose path lane/hook, strike pins within geometric threshold, two rolls.
9. Curling Stone Placement — choose direction, weight and sweep to minimize target distance; three placements.
10. Relay Baton Handoff — step fictional runners, choose outgoing speed/space, transfer inside zone when within one unit.
11. Formation Logic Puzzle — place five different tokens in five slot positions, satisfy five clues and find the unique arrangement. This is fictional logic, not official formation legality. Football Route Maze is a bonus if counting overlap with Field Maze.

All are original abstract entertainment, not actual sport physics, skill assessment, coaching recommendation, athlete performance or result predictions. No betting, real-world prizes, accounts, public ranking or remote data. Native buttons/selects support keyboard/touch; untimed games with optional explicit meter motion; reduced-motion preference does not trigger automatic animation. Personal bests persist locally; play in progress is session-only.

Tests: `node --test tests/scope-mini-games.test.cjs` and `CHROMIUM_PATH=/path/to/chromium python tests/scope-mini-games.browser.py`. 
