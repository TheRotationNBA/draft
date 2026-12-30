# The Full Scope HQ — experience expansion

- Dedicated Explore HQ index routes to Scope 360, War Room, Vault, Awards, Daily Scope, Ask The Scope, encrypted sync, community and Media Studio. Existing routes and magazine QR codes remain unchanged.
- Scope 360 uses the date-specific ESPN scoreboard; final, live, upcoming and followed-team filtering. War Room uses published roster and salary snapshots, local plans and a win-target arithmetic calculator. No claims of exact cap compliance or playoff probability.
- The Vault searches the existing curated history records and finals. Player profiles add reported season trend bars (missing and nonnumeric values omitted, negatives labeled).
- Awards read and vote on actual staff-published Playbook cards through the existing backend. Community uses the existing public-profile, friend, referral and weekly-ranking systems; Media Studio uses protected staff publishing. Do not create extra staff accounts or publish unreviewed Nick articles.
- The Daily Scope is generated when a visitor opens it: personal follows, reported headlines and reported season leaders. Email or background push is not enabled.
- Ask The Scope maps supported sports questions to the published dated statistics snapshot without a model call. Unsupported questions clearly fall back. This is not interactive Gemini. The reviewed Gemini briefing workflow remains prepared for a free-tier API key, and no paid endpoint is enabled.
- My Full Scope Sync uses a new HQ-prefixed 256-bit random capability for an **independent** encrypted preference locker. Client-side AES-GCM, random IV and separate derived access key protect the data, and the server's existing compare-and-swap revision guards concurrent updates. Users explicitly create, connect, preview, restore and update; no credentials, fantasy identity, inbox, GM token, personal account data or browser notification permission are gathered. The existing locker pool has a bounded capacity; sync is manual and optional, not automatic account sign-in.
- Existing RPCs remain unchanged. Existing security advisor notices must be reviewed and tested separately. Never use a public AI key or enable a paid plan without approval.

## Verification
Unit tests cover date/filter behavior, exact snapshot lookup, data allowlisting, encryption authentication and identity isolation. Browser CI checks the new routes, actual UI flow with encrypted locker and ballot fixtures, and existing draft, trade, fantasy, stats and navigation regression suite. Production ballot votes are not made during testing.

## Feature guide
All 21 HQ destinations now have individual feature cards, branded marks and stable magazine landing URLs (`features.html?feature=hq-…`). Existing QR URLs and the earlier feature catalog entries remain unchanged. The HQ and guide link to one another. No new model request, staff access, preference or membership action is introduced by the guide.

## Verified roster membership
Franchise and player pages, depth planning, and comparison selection use the same published roster membership as the simulators. ESPN can enrich matched player details only. Unmatched live listings and absent published members are labeled as feed discrepancies, not transactions; direct links to a non-verified team assignment offer the published profile if known. News remains separate. Never alter confirmed membership or salary ownership based solely on a reported roster feed.
