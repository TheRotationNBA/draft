# Private feedback center — existing Playbook route

The Full Scope already has an authorized private feedback route:
`playbook.html?view=Feedback%20%26%20Bug%20Reports`, linked from Nick’s Editorial Hub and reviewed through the existing staff Playbook desk. This enhancement replaces its simple form with a structured visitor report builder; it does **not** create a duplicate feature, inbox, account requirement, or public ticket system.

## Visitor experience and privacy

Users choose suggestion, bug report or general feedback, category, affected feature, optional preset device/browser, short title, details, reproduction steps and expected result. Nothing is automatically collected from the browser, stored as a draft, or sent. The user prepares a bounded local preview, can explicitly copy or open native share, then separately acknowledges private submission and taps Send. Changing a field invalidates the preview and acknowledgement. Only a confirmed `{ok:true}` response is described as sent; failure retains the local report and asks the visitor to check history before retrying. No automatic retries.

Optional contact is **request a private reply in the existing browser inbox** only. The existing support/editorial privacy rules discourage names, emails, phone numbers, screenshots, private codes and personal contact details; no email field or identity data is collected. Feedback publication consent is always false. The browser token remains inside the existing Playbook transport; the new module gets only the two narrow callbacks `submit_inbox` and `my_inbox`. History is explicitly requested and only feedback/bug records are projected. Losing the browser identity can lose access. Staff responses are private to that browser; response time is not guaranteed.

The report builder rejects obvious contact details, credential-shaped strings, query/fragment links, labeled credentials and unsafe control characters; text is handled as text, not HTML. The server's existing 120-character title/1,800-character report and 5-submissions/24-hour limit remain in use. These checks cannot guarantee removal of every personal detail: the visitor must review the report before sending or sharing. Native share opens only on explicit action and does not send to staff. Copy never submits the report.

The existing [public GitHub support issue](https://github.com/TheRotationNBA/draft/issues/new) is offered as an explicitly public alternative, **without** prefilled report text in its URL. The visitor chooses whether to paste a reviewed, non-sensitive report there. Ask Nick is the verified existing private Playbook route, not an invented email address. No emails, accounts, provider, billing, or production data changes.

## Existing server authorization and optional staged hardening

Read-only inspection verified the existing `scope-playbook` Edge Function accepts feedback through its browser-code transport, derives a server hash, and calls the existing service-role-only `scope_playbook_v1` RPC. Anonymous and ordinary authenticated database roles have no direct EXECUTE grant. `my_inbox` filters by that browser actor; staff review operations require linked enabled admin access. The current frontend is compatible with that existing authorized route and staff queue; no new public or account-gated backend is necessary.

The optional staged `qa/feedback-inbox-hardening.sql` contains the exact current reviewed function definition with **only** its `submit_inbox` branch replaced: strict typed payload, existing length checks, per-browser transaction lock before existing rate limit, obvious sensitive-text reject for feedback/bug, and forced non-public consent for feedback/bug even when spoofed. Ask Nick and Reader Mailbag retain their existing explicit editorial consent. No other branch or database table changes. The rollback file contains the exact reviewed original function definition. Do not apply either in production without comparing current definitions/grants for drift and separate approval. The existing UI/report builder does not require this staged hardening to function.

## Isolated regression

```sh
node --test tests/scope-feedback-center.test.cjs
python tools/test-scope-feedback-center.py
# Disposable PostgreSQL fixture only:
psql -v ON_ERROR_STOP=1 -f qa/feedback-inbox-fixture.sql
psql -v ON_ERROR_STOP=1 -f qa/feedback-inbox-rollback.sql
psql -v ON_ERROR_STOP=1 -f qa/feedback-inbox-hardening.sql
psql -v ON_ERROR_STOP=1 -f qa/feedback-inbox-test.sql
psql -v ON_ERROR_STOP=1 -f qa/feedback-inbox-rollback.sql
```

The actual Playbook route browser fixture intercepts every external request; no real staff message, email, account, or visitor data is sent. SQL role/privacy tests use a disposable minimal inbox schema, exact reviewed function and synthetic browser actors. Actual physical-device staff response UAT remains separate. No new feature label is added to the catalogue solely to inflate feature count.
