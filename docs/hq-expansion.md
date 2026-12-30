# The Full Scope HQ — experience expansion

- Dedicated Explore HQ index routes to Scope 360, War Room, Vault, Awards, Daily Scope, Ask The Scope, encrypted sync, community and Media Studio. Existing routes and magazine QR codes remain unchanged.
- Scope 360 uses the date-specific ESPN scoreboard; final, live, upcoming and followed-team filtering. War Room uses published roster and salary snapshots, local plans and a win-target arithmetic calculator. No claims of exact cap compliance or playoff probability.
- The Vault searches the existing curated history records and finals. Player profiles add reported season trend bars (missing and nonnumeric values omitted, negatives labeled).
- Awards read and vote on actual staff-published Playbook cards through the existing backend. Community uses the existing public-profile, friend, referral and weekly-ranking systems; Media Studio uses protected staff publishing. Do not create extra staff accounts or publish unreviewed Nick articles.
- The Daily Scope is generated when a visitor opens it: personal follows, reported headlines and reported season leaders. Email or background web push is not enabled. A visitor can explicitly download a recurring local-time calendar reminder, then import it into their own calendar. The calendar controls notifications and cancellation; no email address or push subscription is collected.
- Ask The Scope maps supported sports questions to the published dated statistics snapshot without a model call. Unsupported questions clearly fall back. This is not interactive Gemini. The reviewed Gemini briefing workflow remains prepared for a free-tier API key, and no paid endpoint is enabled.
- My Full Scope Sync uses a new HQ-prefixed 256-bit random capability for an **independent** encrypted preference locker. Client-side AES-GCM, random IV and separate derived access key protect the data, and the server's existing compare-and-swap revision guards concurrent updates. Users explicitly create, connect, preview, restore, merge or keep their device preferences and update. Merge preserves unique follows, watchlists and read-alert history, resolves conflicting personal preferences in favor of the current device, and requires a separate Save action. Revision conflicts reload cloud preferences without silently uploading or replacing local data; no credentials, fantasy identity, inbox, GM token, personal account data or browser notification permission are gathered. The existing locker pool has a bounded capacity; sync is manual and optional, not automatic account sign-in.
- Existing RPCs remain unchanged. Existing security advisor notices must be reviewed and tested separately. Never use a public AI key or enable a paid plan without approval.

## Verification
Unit tests cover date/filter behavior, exact snapshot lookup, data allowlisting, encryption authentication and identity isolation. Browser CI checks the new routes, actual UI flow with encrypted locker and ballot fixtures, and existing draft, trade, fantasy, stats and navigation regression suite. Production ballot votes are not made during testing.

## Feature guide
All 21 HQ destinations now have individual feature cards, branded marks and stable magazine landing URLs (`features.html?feature=hq-…`). Existing QR URLs and the earlier feature catalog entries remain unchanged. The HQ and guide link to one another. No new model request, staff access, preference or membership action is introduced by the guide.

## GM report history
Finalized periods remain selectable, with tied league ranks, median, head-to-head results, playoff bye and missing-data labels. Private report cards export locally as PNG or CSV; spreadsheet formula-like strings are escaped. No automatic email, live model request, or real-user account changes are introduced.

## Competition and Media Studio
Ranked leaderboards can filter the displayed top 50 by public GM code or the current manager, retaining original server ordering and position. An absent code does not imply any particular rank outside the displayed results. Staff analytics now provides separate site activity and competition CSVs with aggregate counters only, excluding league IDs, GM codes, account credentials and session records. Formula-like text is escaped.
