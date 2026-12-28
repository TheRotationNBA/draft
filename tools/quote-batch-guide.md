# Full Scope quote games: editorial batch workflow

The existing games use `clubhouse.js`. The three banks are NBA (Courtside Confessions), NFL (Gridiron Unfiltered), and Movies (Script Flip, in End Credit Takes).

## Milestones
Cap each collection at **250 total**. The importer refuses any batch that would cross that cap. Existing source-linked records are not a representation that all legacy entries have been checked.

## Review each record

- Confirm the precise spoken wording and who said it using a reliable source; for films, confirm the film, year, and character. If a quote appears in multiple films or many speakers use the phrase, avoid ambiguity.
- Use exactly three distinct, fact-checked hints, ordered from broad to specific. They must not hand the player the exact answer.
- Document why publication is authorized (example: rights-holder permission or a public-domain source), the reviewer, and the date. A citation is not a license.
- Avoid duplicate lines, including punctuation or capitalization variants, and overlapping excerpts from the same speaker or scene.
- Use genuine lines and remarks only. College basketball and college football quotes belong in their respective sports banks with the optional scope field set to College. Do not use draft facts, filler trivia or paraphrases as quotations.

## Batch input format

Each JSON record has these fields. The example is a fictional illustration, not a production quote.

```json
[
  {
    "quote": "Illustrative example — replace with approved material.",
    "answer": "Example answer",
    "hints": ["Era", "Role", "Specific event"],
    "source": "https://example.com/approved-source",
    "verifiedBy": "Name of editorial reviewer",
    "verifiedOn": "2026-12-27",
    "rightsBasis": "Describe and document permission for publication here.",
    "scope": "College"
  }
]
```

Run a validation-only pass:

```sh
node tools/import-quote-batch.mjs NBA approved.json
```

After human editorial review:

```sh
node tools/import-quote-batch.mjs NBA approved.json --write
node --check clubhouse.js
```

Inspect the resulting diff. Verify the source links appear after answering, three hints each cost 25 points, and all questions are exhausted before a repeat. Keep the movie launcher inside End Credit Takes. Commit only reviewed data, not private rights documentation or account credentials.
