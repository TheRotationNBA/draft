# Party Challenge Maker
Five local, independently playable outcomes at `scope-party.html?tool=quiz|pairs|tiers|score|words`.

- **Custom Quiz**: write up to 30 original questions with three options and a marked answer, then play an actual checked quiz. Correct options and the local result are displayed after answering.
- **Matching Pairs**: write up to 12 distinct associated pairs, shuffle the hidden cards, match by pair identity, and count turns.
- **Tier Board**: rank up to 30 arbitrary user-entered entries in a local S/A/B/C/D or unranked board with keyboard-accessible selects and a text export.
- **Scorekeeper**: record up to 20 manually scored rounds for 2–8 private groups; view arithmetic totals and export the actual sheet. No claims of verified competition.
- **Forbidden Words**: create up to 30 original word cards, each with three forbidden clue words; reveal one card to the clue giver and privately record guessed/passed outcomes.

All tools save only their own edited game data in this browser, not transient play sessions. Explicit per-tool versioned JSON export/import; bounded file size, strict formats, capped fields, matched tool type, confirmation before replacement, text-only rendering, no remote dependencies, no account or public rankings. Text exports are available for score/tier tools. Use only your own original prompts and entries; no wagers, paid entry, prizes or posting.

## Verify
`node --test tests/scope-party.test.cjs`

`CHROMIUM_PATH=/path/to/chromium python tests/scope-party.browser.py`
