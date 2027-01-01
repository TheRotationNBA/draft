# Rec League Organizer
Four distinct manual planning workflows at `scope-rec-league.html?tool=fixtures|rotation|attendance|practice`.

- **Fixtures & Standings (one integrated workflow)**: circle-method single round robin for 3–10 team aliases, all unique pairings, one bye per round for odd counts, manual scores 0–999 and blank/incomplete games excluded. Standings use wins 3, draws 1, losses 0, then score difference, scores for, alias and original team index. Changing team count confirms before clearing saved results.
- **Equal-Time Rotation**: 3–12 aliases, 5–120 game minutes and 2–8 concurrent player slots capped by roster; compare each manually planned minute allocation to equal target. Suggestion distributes integer minutes with at most one minute difference and exact aggregate. Not a feasible substitution timeline or training recommendation.
- **Availability Board**: up to 20 aliases and 8 user-entered dates with unanswered/available/maybe/unavailable/attended/absent statuses; per-date counts, no contacts or registration. Date edits warn before clearing its existing statuses.
- **Practice Planner**: up to 12 user-defined activity labels, durations and equipment; time-of-day timeline rolls across midnight and comma-separated equipment names are deduplicated. No prescribed drills, training or medical advice.

Browser-local settings and explicit text export; no external services or account, no official results, entry fees, wagers, cash or prizes. Use fictional or non-personal aliases only. Each plan can be independently reset with confirmation.

Tests: `node --test tests/scope-rec-league.test.cjs` and `CHROMIUM_PATH=/path/to/chromium python tests/scope-rec-league.browser.py`. Actual browser tests at 390px/1440px exercise all four direct UI workflows, calculated outputs, downloads and persistence.
