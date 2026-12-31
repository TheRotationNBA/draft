# Our GM — deleting a fantasy league

## Commissioner

Open Our GM Fantasy Basketball or Football, select your league under My leagues, select **Delete league** at the top of the league page (the separate commissioner-only confirmation panel also works). Type the exact league title to enable **Delete league permanently**, then confirm the warning. This affects the selected league only. Other managers cannot delete it. Ordinary league members do not see the control. A role label shows whether the current private manager key is the commissioner, another team manager or a guest. If you created the league with another browser/device, restore that manager key from My leagues; signing in to the Staff Studio does not authenticate the fantasy manager. While the exact-title confirmation is open, live draft or season refreshes preserve the typed confirmation, while confirmed removal or access/identity changes take precedence.

## Site administrator

Sign in to [Staff Media Studio](https://therotationnba.github.io/draft/admin.html) with an authorized administrator account. Open **Leagues**. Search by title or exact invite code (use the code when more than one league has the same title). Expand **Delete league** in the correct NBA/NFL card, type its exact title, and confirm. The admin action targets the exact league, not all leagues sharing the title.

## Effect and safeguards

This is permanent removal from active site storage, including the league's teams, draft, rosters, results, chat, and league-specific historical records. Removed leagues disappear from discovery and member directories. Other devices remove their stale saved league links on a verified missing-league response. The feature cannot restore a deleted league from the site; existing encrypted disaster-recovery backups are separate. No deletion occurs merely by opening a league or its deletion panel. Do not delete an active competitive league without first communicating with its members.

The database validates commissioner ownership against the current league membership and hash of the private manager key, with an exact room code and matching title. The staff route checks authenticated confirmed staff identity and administrator role, with exact target identity and title; regular members and unauthenticated requests cannot delete. The deletion is atomic and limited to one target and its dependent league records. Other leagues, current NBA/NFL rosters and trivia are unaffected.

## Release validation

December 31, 2026: database authorization and deletion logic verified in rollback-only fixtures both before and after deploying the schema change. Correct commissioner and authorized administrator succeeded against synthetic leagues; non-owner member, nonmember, missing/wrong confirmation, and unauthenticated staff were denied; unrelated synthetic league remained intact. Private helper execute access remains restricted, and a public unauthenticated admin deletion request returned HTTP 401. Browser regressions use independent mock manager contexts and a mock administrator, including identical league title search and exact target selection. **No existing real league was deleted in testing.**
