# Fan Night · six standalone utilities

The exact base feature catalog and existing Film Room were checked before implementation. The existing movie watchlist, rankings, current game calendar, daily/weekly reminders, movie games and social sharing remain unchanged. Fan Night covers event logistics rather than scores, rankings or a second general movie list.

- `scope-fan-night.html#plan` Watch Party Scheduler: user-entered title, venue, date/time/time zone and duration; real UTC iCalendar export, including explicit rejection of nonexistent DST times and explicit earlier/later choice for repeated times. Copy/download invitation drafts only.
- `#replay` Spoiler-Free Replay Queue: manually entered sports replays, title hidden unless explicitly revealed, ordered replay status, no game feeds/results or metadata fetch. It is not the existing film watchlist.
- `#ready` Viewing Readiness Checklist: device-local setup progress, official NBA Watch and NFL Ways to Watch links verified Jan 1, 2027 UTC. Those sites can contain spoilers; no availability, subscription, blackout, price or entitlement claimed. Film viewing must be checked with the official studio, cinema or licensed provider.
- `#crew` Crew RSVP & Snack Planner: anonymous counts, confirmed/maybe capacity, per-person portions/drinks/budget, draft RSVP text tied to optional saved party plan. No orders, bookings, invitations or messages sent.
- `#draw` No-Repeat Movie Night Draw: uniform random choice from user-supplied titles (2–40, case-insensitive dedup), private round history and reset. Never claims title availability.
- `#timer` Break Timer: elapsed-time countdown, pause/resume, custom 1–60 minutes and reset. No background notification/audio; foreground page only.

Saved plans, replay queue, checklist, crew and movie draw settings reside under `scopeFanNightV1` in browser-local storage. Reveal state and timer are memory-only. No account, database, cookies, private identity, external API or contacts. External links navigate only upon explicit visitor click. Shared text/ICS downloads are separate copies; review a venue before sharing. No automatic social post, invitation or email.

Unit tests cover calendar date/time/DST/ICS escaping and folding, RSVP validation, replay sanitation, no-repeat draw and elapsed timer. Browser fixture tests all six on 390px and 1440px, reduced motion, downloads, local persistence, no horizontal overflow, no external requests and no page errors. The branch-only workflow is QA-only and need not be merged to main.
