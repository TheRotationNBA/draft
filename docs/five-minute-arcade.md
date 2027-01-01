# Five-Minute Arcade
Five distinct local-only original puzzle mechanics, separate from the existing Scope Arcade fact quizzes, roster relay, matching-pairs memory and Film Lockbox:
- `five-minute-arcade.html?game=tiles` Court Tile Slide. Rebuild an original unbranded court SVG as a numbered 3×3 sliding tile puzzle. Solvable random walk from target, only adjacent legal moves, keyboard arrows or touch/click, move count and win.
- `five-minute-arcade.html?game=code` Shape Codebreaker. Guess a four-icon code from six named shapes, with duplicates allowed. Exact and misplaced feedback counts duplicate icons correctly. Eight guesses with actual win or revealed pattern; no stakes.
- `five-minute-arcade.html?game=nonogram` Icon Nonogram. Original 7×7 abstract icon patterns with row/column run clues. Fill or mark empty squares, keyboard movement, compare clue matches, accept any valid matching grid.
- `five-minute-arcade.html?game=sequence` Pattern Recall. Study a named pattern, hide it with one explicit action, recall through the icon buttons, retry a missed round. Four rounds increase from 3 to 6 icons. No flashing, timed removal or forced speed.
- `five-minute-arcade.html?game=maze` Field Maze. Deterministic DFS-generated connected field grid with reciprocal walls, step-by-step touch/click or keyboard arrows and text coordinates/open directions. Show actual moves and minimal path length once finished.

Daily seed combines the Eastern calendar date (taken on page load or Daily selection), game and attempt 0; practice increments the local session attempt, restart preserves the seed. Finite puzzles may recur. Play state is session-only and resets on page reload; no fake scores, identity, saved leaderboard, tracking, money, prizes, wagering or external calls. All original visuals generated in code. Page CSP denies network requests, external scripts and form posting. Keyboard and screen-reader text alternatives provided; no claim of formal accessibility conformance. Reduced-motion users get static interaction (no animation or flashing).

## Verification
`node --test tests/five-minute-arcade.test.cjs`
`python tools/test-five-minute-arcade.py` (Python Playwright, Chromium, optional CHROMIUM_PATH).

Deterministic unit proof includes Eastern midnight boundary, 100 solvable tile and nonogram seeds, duplicate code feedback, pattern rounds, reciprocal connected maze walls and legal shortest path. Real Chromium 390px/1440px test solves all five puzzles via visible controls, checks restart/daily/practice and mark interaction; uses keyboard tile and maze navigation, actual touch taps in mobile maze, no horizontal overflow or remote requests. No production visitor data or ranking.
