# Fan Identity Design Lab
Four independently editable original creative tools at `scope-identity.html?tool=badge|jersey|sign|bracket`.

- **Team Badge**: edit fictional name and secondary text, choose three shield/circle/diamond shapes, four original constructed emblems and five palettes; export a standalone SVG.
- **Jersey Kit**: edit fictional team name and two-digit number; front/back views with side, diagonal or band stripes; download standalone SVG.
- **Fan Sign**: original typographic headline/secondary text, stack/stripe/spotlight layouts and palettes; download standalone SVG.
- **Friendly Bracket**: create a personal 4- or 8-participant single-elimination tournament, choose winners and allow corrections that clear only the downstream path; export current bracket (including unresolved matches) as SVG. No automatic outcome, prizes, paid entry or betting.

This is independent of simulated franchise ownership, stats share cards, account/profile, official playoff forecasts and film bracket battles. Designs use only built-in vector geometry and user-supplied text, and are stored under one browser-local key; they are never uploaded. Reset affects only the selected design and prompts before deleting. Export uses only generated SVG with escaped text and fixed geometry, colors and attributes; no references to remote images or fonts. Do not use real team marks or claim official merchandise.

## Tests
`node --test tests/scope-identity.test.cjs`

`CHROMIUM_PATH=/path/to/chromium python tests/scope-identity.browser.py`

The isolated browser test covers direct entrance 390px and 1440px, all four editors and downloadable SVG contents, persisted designs, bracket winning and upstream correction.
