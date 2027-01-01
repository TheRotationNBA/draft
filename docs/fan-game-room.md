# Fan Game Room

Ten separate original local casual-game workflows, distinct from existing Scope Arcade matching pairs/trivia, Five-Minute Arcade tile slide/codebreaker/nonogram/recall/maze, Sports Logic Arcade equipment pushing/toggling/route pairs/score grid, and party/word puzzles.

Routes are `fan-game-room.html?game=` with these values:
- **boxes** Court Box Claim — pass-and-play dot-edge claiming, completed boxes score and retain turn.
- **flip** Flip the Field — 6×6 disk capture and flipping, forced pass if no legal action, most disks wins.
- **checkers** Mini Court Checkers — 6×6 diagonal moves, mandatory forward captures, capture chains and kings; promotion ends the jump chain; no legal move loses. Draw after 80 quiet or 250 total moves.
- **four** Four in Formation — gravity column drops, horizontal/vertical/diagonal four-in-a-row.
- **nim** Token Takeaway — remove one or more tokens from exactly one pile, taking last token wins.
- **merge** Score Tile Merge — slide/merge equal values at most once per move, deterministic new 2/4 tile, reach 128; no-move loss.
- **solitaire** Face-Up Fan Tile Solitaire — 4×4 visible matched symbols, only open-side tiles can be removed; generated solvable arrangement; independent of memorizing hidden cards.
- **peg** Peg Jump Drill — reverse-generated solvable solitaire peg arrangement, orthogonal jumps remove pegs until one remains.
- **hex** Hex Rivalry — staggered 5×5 placement board, competitive adjacency path from opposite borders, not route-pair puzzle.
- **bowls** Bowl Pass — four bowls per player, sow tokens in a ring, store extra turn, opposite-bowl capture and end sweep.

Pass-and-play games use two fictional side labels Home/Away; no automated opponent, remote multiplayer, wager, prize, ranking or account. Solo games have optional deterministic practice variations and restart current pattern. State exists only in the current page; no network, storage identifier, social posting, or external data. Static CSS and code-native original graphics. CSP forbids external connections and form submission. All selectable pieces have labeled buttons, text owner markers, visible legal edges, keyboard-focus support, responsive layouts, reduced-motion support. No formal accessibility certification.

Verification: `node --test tests/fan-game-room.test.cjs` and `python tools/test-fan-game-room.py` (Python Playwright/Chromium, optional CHROMIUM_PATH). Tested 11 unit rules and 20 completed actual browser workflows (10 games each 390px touchscreen and 1440px mouse), reset, no horizontal document overflow, zero external requests, original SVG-free CSS/vector-like geometry. No production deployment.
