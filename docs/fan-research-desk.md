# Fan Research Desk
Five distinct browser-only entries for the Full Scope feature catalog:
- `fan-research-desk.html?view=ledger`: Claim & Evidence Ledger. Enter a checkable claim, public source and URL, firsthand observation, relation and user-assessed confidence. Add multiple evidence rows to see supporting/challenging/context counts; edit or export.
- `fan-research-desk.html?view=compare`: Source Comparison. Enter two different public-source accounts of the same topic; compare author/method, evidence and limitations using the same neutral rubric; record agreements/disagreements.
- `fan-research-desk.html?view=chronology`: Reporting Chronology. Record sourced events with event dates and timing caveats; entries are automatically sorted by date and exported in that order.
- `fan-research-desk.html?view=citations`: Reading List & Citation Builder. Enter known author, title, publisher, publication and access dates and URL; generate sorted, consistent plain-text references. Unknown dates remain explicitly unknown. Not a formal APA/MLA compliance engine.
- `fan-research-desk.html?view=interview`: Interview Preparation. Record a public background source, interview angle, open-ended question and neutral follow-up. This is not a debate rehearsal or automated outreach.

All tools use separate arrays in a single browser-local key. No network access, no sign-in, no social posting, no scraping, no API, no DB migrations, no new tracking or provider cost. The page includes a CSP denying connections, form submission and external scripts. Only an intentional click on a source link opens an external website. Public-source URLs are checked for scheme, embedded credentials, private parameters and obvious local hosts; no tool verifies whether a source is reliable or accessible. The user must check sources personally. Text output is not HTML, and imported or stored values are revalidated. Export and copy are user initiated, and the page warns users not to enter private data and to review before sharing. Local storage is not encrypted; it is accessible to the browser profile owner and same-origin scripts. The tool avoids secret or hidden identifiers. A corrupt storage gate preserves original stored text until the visitor explicitly clears it; stale concurrent tabs cannot overwrite changed storage. A maximum of 100 records per tool keeps local storage bounded.

## Verification
`node --test tests/fan-research-desk.test.cjs`
`python tools/test-fan-research-desk.py` (requires Python Playwright and Chromium; optional `CHROMIUM_PATH`).

Tests check all five paths, validation, chronology ordering, citations, grouped evidence, corrupted storage preservation, cross-tab stale write, copy/download and layout at 390/1440. No externally connected data or logged-in accounts used. Source validation cannot establish trust; no real visitor trial performed.
