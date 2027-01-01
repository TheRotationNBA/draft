# Fan Venue & Event Operations Lab

Five original independent fictional planning tools:
- `fan-venue-ops.html?view=layout` — Seat-block Sketch: add colored blocks at unique coordinates in a four-by-four grid, with row × seat count, accessible SVG description, ordered text cards and totals. No dimensions, actual occupancy, sightline, accessibility-route or egress modeling.
- `fan-venue-ops.html?view=checkin` — Check-in Arithmetic Sandbox: choose a fictional total, identical desk count, entries per desk per minute and interval; receive simple multiplication and min arithmetic (processed, remaining and unused toy units). Fixed arrivals at time zero, no waiting-time estimates, crowd flow prediction or staffing recommendation.
- `fan-venue-ops.html?view=rooms` — Parallel Room Run-of-Show: record named fictional rooms, sessions, single-day start/end and handoff notes; see chronological cards and overlapping same-room time pairs. Adjacent boundaries do not conflict. This does not reserve rooms.
- `fan-venue-ops.html?view=crew` — Crew Rotation Planner: enter fictional aliases, roles, shift windows, and a self-chosen fictional target; overlap checks under the same normalized alias, count distinct aliases at time intervals formed by start/end boundaries, including gaps. Initial target 2 is an invented example, not a recommended level.
- `fan-venue-ops.html?view=equipment` — Equipment Load-in Checklist: planned, loaded and returned quantities; enforce returned ≤ loaded ≤ planned; show exact quantity differences per item and aggregate totals. No purchasing, real inventory, safety or rigging judgments.

Each tool has independent records in one bounded local-browser key, edit/delete, confirm clear, actual text copy and local file download. Data is not encrypted; browser storage is accessible to its profile owner and same-origin scripts. The page instructs users to enter invented data only. Strict CSP blocks network connections, form submission and external scripts; no account, live data or external messages. Stored values are revalidated, malformed data retained behind explicit reset gate, and changed concurrent storage prevents accidental overwrites. Integer inputs bounded and time values constrained to one fictional day. No safety assurance, bookings, legal claims, financial transaction, betting or real-world operating advice. Tools are for educational and creative practice only.

## Tests
`node --test tests/fan-venue-ops.test.cjs`
`python tools/test-fan-venue-ops.py` (Python Playwright, Chromium; optional CHROMIUM_PATH).

Synthetic browser tests at 390 and 1440 cover all five real routes, editable seat totals and accessible SVG, coordinate collision, desk arithmetic, overlap and adjacent times, unique alias counts/coverage target, load-in/return constraints, actual copy/download, layout, storage recovery and stale writes, zero remote requests. No actual venue or visitor was tested.
