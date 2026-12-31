# Personalized homepage

The real home entry at `football.html#home` gains a personal section after the existing sports HQ feature and scoreboard. This does not replace the main news, design, featured game, simulation pages or competition destinations. No scores are repeated; only upcoming favorite-team games are shown.

- Team follows reuse `scopeSportsPrefs`, the existing My HQ preference object. No automatic favorites, account setup or cloud writes. Reported news uses the existing public headlines reader and filters locally; date and source status are displayed.
- Schedules use the ESPN league scoreboard for the next seven Eastern dates and only known team identities, future scheduled games and exact followed-team matches. Unavailable feeds are explicitly marked and never treated as complete.
- Favorites/recent/resume read the existing explicit shortcuts `scopeNavFavoriteV1` and `scopeNavRecentV1`. No automatic activity tracking. A recent link is recorded only when an explicit shortcut is selected, as in existing navigation.
- Unfinished cards read known device-local Daily Passport response counts and saved Fan Predictions needing result checks. Ranked competition and other progress must be checked inside the feature; no invented private status or scores.
- The section clearly identifies device-local preferences. Existing optional encrypted dashboard transfer remains independent; no new user sync, billing, tracking endpoint or password connection.
- Run `node --test tests/personal-home.test.cjs` for exact source identity, safe relevant headlines, date/phase filtering, truthful unfinished status and entry hooks. Browser responsive and live source checks remain separate.
