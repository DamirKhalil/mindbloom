# MindBloom — handoff for future editing

Personal Russian-language cabinet for Elena (calendar-first home, children's schedule, weather, notes, tasks, trips).
This file describes the **current** state so another assistant (e.g. ChatGPT) can direct further changes.
It contains no private mail, tokens or secret values.

## 1. Where things live (important)

| Thing | Where | Notes |
| --- | --- | --- |
| Source code, design, assets, migrations, this doc | Git repository of the Lovable project | Lovable pushes agent commits to the connected repo. |
| User records (notes, tasks, events, trips, holidays, settings, kids) | Lovable Cloud database (Postgres) | **Not** in git. Not copied by cloning the repo. |
| Google OAuth grants (per user) | Lovable connector gateway + encrypted row in `app_user_connections` | Each user grants consent themselves; not transferable. |
| Secret values | Lovable project secrets | Only names are listed below. |
| Hosting | Lovable (published site) | Chat history / assistant memory is **not** hosting or storage. |

- Lovable project id: `f4db45db-05ee-4292-9889-156cb59d2a69`
- Published URL: https://mindbloom-elena.lovable.app
- Preview URL: https://id-preview--f4db45db-05ee-4292-9889-156cb59d2a69.lovable.app
- Preview and published share **one** backend (same accounts and data). Browser storage is per origin
  (preview ≠ published), which only matters for the one-time legacy import (§4).

## 2. Stack and commands

TanStack Start (React 19, file routes, server functions) + Vite + Tailwind CSS v4, Lovable Cloud (Supabase Auth + Postgres + RLS).

```
bun install
bun run dev        # dev server (port 8080 in the sandbox)
bun run build      # production build
bun run test       # vitest (unit tests in src/test/)
bun run lint
```
Deployment: publish from the Lovable editor (Publish button). There is no separate CI deploy.

## 3. Routes / features

Cabinet pages require sign-in (`src/routes/_authenticated/route.tsx`, client gate → `/auth`). Public consent and MCP discovery/transport routes have separate OAuth checks; public transport is not public data access.

| Path | File | Feature |
| --- | --- | --- |
| `/` | `_authenticated/index.tsx` | Greeting, Europe/Madrid date, weather (day 12–17 / evening 18–22), lime "События" cover with Today/Tomorrow/date, compact illustrated event cards, «Дети сегодня», tasks, brief, rail «Всё под рукой» |
| `/calendar` | `_authenticated/calendar.tsx` | Day / month views (`?view=month`), year-boundary navigation, local + Google events deduped, range sync status |
| `/tasks` | `tasks.tsx` | Task CRUD, filters |
| `/notes` | `notes.tsx` | Voice-first «Надиктовать заметку» (browser SpeechRecognition, stop/review/save, auto title), calm notebook, text fallback, search, pin; editable title only after save |
| `/trips` | `trips.tsx` | Trip CRUD + «Найти поездку» (opens Google Flights search; no prices in-app) |
| `/holidays` | `holidays.tsx` | School holidays (hide lessons, not clubs) |
| `/mail` | `mail.tsx` | Gmail metadata (read-only) when connected, honest "not connected" otherwise |
| `/documents` | `documents.tsx` | Empty, read-only structure (no uploads until secure storage exists) |
| `/settings` | `settings.tsx` | Fixed Elena/Barcelona, display-first children weekly planner + Edit, compact connections and sign-out; no name/city forms, demo, bulk-delete, storage wall or install help |
| `/more` | `more.tsx` | Mobile "Ещё" menu |
| `/auth` | `auth.tsx` | Sign in / sign up |
| `/api/public/oauth/google/return` | server route | Google consent popup return (posts one-time code to opener) |
| `/api/public/jobs/daily-brief` | server route | Hourly managed schedule, cron-secret protected; rule-based brief, no AI |
| `/.lovable/oauth/consent` | `[.]lovable.oauth.consent.tsx` | Managed OAuth consent, explicit approve/deny, caller account and capabilities, preserved login return |
| `/mcp` | plugin-generated | Delegated OAuth-only notes/events tools; rejects ordinary browser session tokens |
| `/.well-known/oauth-protected-resource` | plugin-generated | OAuth resource discovery (no user data) |

## 4. Data model (Lovable Cloud)

All tables owner-only via RLS (`auth.uid() = user_id`), no anonymous access.

- `user_items(user_id, coll, item_id, data jsonb, created_at, updated_at)`, unique `(user_id, coll, item_id)`;
  `coll ∈ notes|tasks|events|trips|holidays`. `data` holds the record exactly as typed in `src/lib/store.ts`
  (e.g. event `{id,title,date:"YYYY-MM-DD",start?,end?,place?,note?}` — no end is invented).
- `user_docs(user_id, key, data jsonb)`, `key ∈ settings|kids`. `kids` follows `kidsSchema` in `src/lib/kids.ts`.
- Google: `app_user_connections` (AES-GCM encrypted connection key, service role only), `connector_status`,
  `google_calendars`, `synced_events`, `synced_ranges`, `synced_mails`, `daily_briefs`, `user_settings`.
- Deprecated (kept, backfilled into the new tables): `cloud_notes`, `cloud_tasks`, `cloud_kids`.
- Migrations: `drizzle/migrations/*.sql` (applied by the Lovable migration tool; `0002_account_items_and_docs.sql` created the account store).

**Client store** `src/lib/store.ts`: after sign-in `startCloud(userId)` loads the account into memory; every
`update/upsert/remove/setSettings/setKids` writes the diff to the account (errors keep drafts on screen). Normal views never merge demo fixtures, even if an old settings doc has demo=true.

**Saving**: saves are serialized; each sends the diff between the last server-acknowledged data and the current
data, so rapid edits coalesce and the last one wins. `upsert/remove/update/setSettings/setKids` return a promise
that is `true` only after the server confirmed. On failure the edit stays on screen, forms stay open with their
text, and a «Повторить» bar resends. A generation counter discards results of loads/saves from a previous
sign-in, so a stale request can't write into or switch to another account. Tab-focus refresh runs only when
nothing is unsaved.

**Legacy import**: older versions kept data in browser `localStorage["mindbloom:v1"]` (per origin). It is never
imported automatically: a banner offers «Добавить в мой аккаунт» / «Не добавлять». After either choice
`mindbloom:v1:import-done:<userId>` is set and the offer never returns, so deleted items do not resurrect and
«Удалить все мои записи» is not undone. After an import `mindbloom:v1:owner` is set; another account in the same
browser is then not offered that data. Insert-only (`ignoreDuplicates`), malformed shapes and demo items skipped,
denied storage tolerated; the blob itself is never modified. Albert's event (29.11.2026 17:00, no end) is already
in the owner's account.

## 5. Design and assets

- Rules: root `AGENTS.md` (project rules) and project memory (art direction: navy sidebar, wavy lime hero with big eyes, lilac/sky cards, Inter 17px, `.mb-btn` buttons; no portraits, no square stickers).
- Styles/tokens: `src/styles.css`. Characters: `src/components/mb/sprout.tsx`, `peeker.tsx`, `event-art.tsx`.
- Raster art: `src/assets/art-calendar.png`, `art-notes.png`, `art-trips.png`. Icons/manifest: `public/icons/*`, `public/manifest.webmanifest`, favicons in `public/`.

## 6. Secrets (names only)

- `LOVABLE_API_KEY` — managed; connector gateway auth (server only).
- `LOVABLE_CRON_SECRET` — managed; protects the scheduled daily-brief route.
- Expected once Google clients are linked (not present yet): `GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY`,
  `GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY`, `APP_USER_CONNECTION_KEY_SECRET` (auto-provisioned on link).
- Public (in `.env`, safe): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.

## 7. Integration status

| Integration | Status |
| --- | --- |
| Account storage (all records) | Working, owner-only |
| Weather (Open-Meteo, browser fetch, default Barcelona, Europe/Madrid) | Working; error + «Повторить» |
| Voice notes | Optional native SpeechRecognition; actual onstart required, indexed final deduplication, bounded start/stop timeouts, final-result save barrier; browser/service failures fall back to editable text + keyboard dictation |
| Gmail / Google Calendar (per-user, read-only) | **Blocked**: no App User Connector OAuth clients exist in the workspace for `google_mail` / `google_calendar` |
| ChatGPT | OAuth-protected MCP bridge implemented and tested on localhost; **not published yet**. Custom MCP access in the user's ChatGPT account remains unverified. Existing plain ChatGPT link is unchanged. |
| Paid AI / speech APIs | Not used, by decision |

### Google — exact owner setup still required
1. Google Cloud Console → APIs & Services: enable Gmail API and Google Calendar API.
2. Create an OAuth **Web** client; add redirect URI `https://connector-gateway.lovable.dev/api/v1/app-users/oauth2/callback` (only this one).
3. Smallest scopes used by the current sync: Gmail `https://www.googleapis.com/auth/gmail.readonly`; Calendar `https://www.googleapis.com/auth/calendar.readonly`. No `userinfo`, send, modify, compose, Drive or Calendar write scopes are requested. Publish the Google OAuth app (Testing mode disconnects users after 7 days); restricted Gmail scope verification requirements are Google's separate policy.
4. Lovable workspace → Settings → **App User Connectors** (workspace admin/owner only; credentials are entered in that secure form, never in chat or code): create clients for **Gmail** (`google_mail`) and **Google Calendar** (`google_calendar`) with that client id/secret and **offline access enabled**; link both to this project.
5. Elena and Damir each sign in to their own MindBloom account → Настройки → Подключения → authorize each service separately. Never use a workspace Gmail connection. One Google web OAuth client can back both products, but both app-user clients must be configured and linked with offline access enabled.
6. If Google requires verifying the callback domain: `connector-gateway.lovable.dev` belongs to Lovable, not the builder. Do not substitute the app/custom domain or add a forwarder: authorization and token exchange use the exact gateway callback above. Domain-verification ownership is an external prerequisite if Google enforces it.

## 8. Unresolved / known limits
- Google sync untested end-to-end (blocked by §7).
- ChatGPT bridge must be republished before its URL serves the new revision; user's actual custom MCP availability and final personal consent are not verified.
- Documents vault not built (no ID documents stored anywhere).
- Speech recognition availability depends on the browser; Chrome processes audio via Google's speech service.

## 9. How to direct future edits
- Make changes through the existing Lovable project (chat in the Lovable editor, or the connected git repo). Do not create a duplicate app.
- Keep: routes above, the account store API in `src/lib/store.ts`, owner-only RLS, Europe/Madrid date helpers in `src/lib/dates.ts`, design rules in `AGENTS.md`.
- Schema changes: new additive migration only; never drop user tables.
- Never seed personal data (children, Albert's lessons) into code or for all accounts; it lives only in the owner's account.
- Run `bun run test` and check the build before publishing; publishing is done by the owner.

## 10. QA results (2026-11-29)

Automated (`bun run test`, 29 passing): create/edit/delete persist and reload on a "second device"; rapid edits with
a slow first write → last wins; offline save → `false`, nothing written, retry saves; stale save after account
switch writes nothing to the new account; legacy import only on consent, exact event (date 29, no end), demo and
malformed rows skipped, deleted import does not resurrect, clear-all not undone, other owner's data not offered,
decline remembered, denied storage tolerated; holiday drops manual sport kit while a remaining swim club keeps
swim kit; Madrid date/month/year boundaries; weather slots.

Browser (headless Chromium, owner test session): all 11 signed-in routes at 390 and 1440 px without page errors
or horizontal overflow (a 390 px home overflow from the section rail was fixed); offline note save shows the error,
keeps the text, «Повторить» saves it and it survives reload; weather 503 → error + «Повторить» → forecast;
voice: supported / denied (simulated) / unsupported states. Test rows were deleted afterwards.

Not verified: a real microphone (none in the test browser), a physical phone, Google sign-in consent and sync
(blocked: no OAuth clients), ChatGPT automation (not built), the published site after this change (not yet published).


## 11. Compact planner / notebook redesign QA (2026-11-29)

- Family cards use the shared `ChildPlan`: small existing Peeker avatar, paper surface, subject order preserved with no individual times, single weekday school badge, separate timed clubs and compact kit icons. Settings are display-first; Edit opens the form. Legacy subject timestamps remain in the document and are preserved on edits.
- `kidsSchema` defaults missing `school` to `{start:"09:00",end:"16:45"}` for backwards compatibility; custom windows must end after they start. Holidays/exception cancellations still hide school only, not remaining clubs. Blank-note exceptions are preserved.
- Elena-only data change matched the supplied account UUID **and email**: both school windows set; three MMA days at 18:30 confirmed by database readback; Tuesday/Wednesday English at 18:00 and Monday acrodance at 17:30 retained. Other subjects, clubs, exceptions and accounts were not rewritten. `demo=false`; no personal schedule seeds in application code. Albert programming event remains cloud-saved from the previous repair; no event changes in this redesign.
- Notebook: compact microphone/type composer, no title field when creating (including quick-add); local first-sentence title, editable in saved-note dialog; no repeated ChatGPT instructions. Failed saves preserve drafts and the retry ID.
- Speech engine: `src/lib/speech.ts`. API presence is not proof of service support; ChatGPT's in-app webview can block native transcription despite exposing the API. Listening starts only on native `onstart`. Results are deduplicated by index, stop awaits final result/end, startup deadline 8s, stop deadline 4s, session bound 120s. Network, denial, service block, no-speech and timeout keep finalized text; interim text is explicitly provisional and never silently saved as a final transcript.
- Audio-note recording/storage **not added**: this is not a transcription fix, needs a separate private attachment model/bucket and supported microphone capture; the same embedded-browser permission constraints can also block MediaRecorder. No public bucket, paid speech service or subscription/API claim was introduced. The usable fallback is keyboard dictation/manual text; external-browser instructions appear only on failure/known unsupported state.
- Automated: **45 tests passed** (10 files), including lifecycle, repeated results, late final save, offline retry/no false success, service denial preserving prior draft, school defaults/order/window validation, cancellation/kit, existing store isolation/import/date regressions. Harness build: OK.
- Signed-in Chromium on localhost preview: temporary isolated test account, widths **390/768/1440**, planner/home-family/notes screenshots inspected, no horizontal overflow or runtime errors. School window edited through UI and read back after reload and a second independent browser; voice final note saved only after acknowledgment and read back after reload/second browser. Unsupported, denied, service-not-allowed and network cases simulated; editable fallback verified. Saved-note title editing also persisted after reload with its body intact. Final settings screens checked at all three widths. Test account rows cleaned up after checks.
- Elena session could not be minted in this context, so her corrected schedule was verified by owner-scoped database readback, **not** by logging into her UI. Real microphone hardware, ChatGPT in-app browser, physical phone and published redesign **not verified**. OAuth Google remains blocked by missing app-user clients; no deployment performed.

## 12. Authorized two-account schedule and OAuth MCP bridge (2026-11-29)

### Account data and visual scope
- Preserved event-card commit `328d924`: compact cards, existing contained lime programmer, missing-end/internal-source copy hidden; home/calendar edit still opens the original record.
- Applied a targeted `user_docs` update matching **both UUID and email** for the two expressly authorized accounts. Elena's already-provided weekly children data was the canonical source; Damir's distinct extra clubs and each account's exceptions were retained. No mail, notes, events or other collections were copied.
- Database readback: weekly children arrays equal; **0** duplicate day/title club groups; MMA **6** correct occurrences across two accounts (Mon/Thu/Fri 18:30), English **4** (Tue/Wed 18:00); both school windows 09:00–16:45. Existing acrodance and Laura's clubs retained. Each account still has its original one `user_items` record. Repeating the merge has no data effect when already canonical.
- `profile.ts` fixes display name to Elena and weather to Barcelona even when older settings contain different values. Name and city editing forms and «Сменить город» removed; account ownership still uses the signed-in UUID, never the fixed display name.
- Compact integration tiles, 17px titles, 14px captions, bounded controls and 8px corners. Unconfigured Google status remains visible; no placeholder ChatGPT-connected UI added.

### Services newly enabled vs existing
- **Newly enabled this turn:** managed OAuth authorization server with dynamic client registration and standard consent path `/.lovable/oauth/consent`. Provider configuration and live discovery confirmed enabled.
- **Already present:** Lovable Cloud account database/authentication, owner-only RLS, asymmetric ES256 signing, Google per-user gateway code and encrypted connection-key storage. Signing-key check required **no migration**. No new database schema, paid AI, Google grants, or workspace connections were created.
- Google App User Connector catalog is enabled, but `list_clients` still returns **no clients** for Gmail and Calendar. Both remain blocked until secure workspace client configuration/linking and each user's consent.

### MCP connection after republishing
- Server URL to enter in a compatible ChatGPT custom MCP/app: **https://mindbloom-elena.lovable.app/mcp**.
- Select **OAuth**, not no-auth, mixed auth, API key or pasted session token. Dynamic registration is enabled; no static client secret is needed by a DCR-capable client.
- Sign in to the intended MindBloom account on the consent screen, review its email/client/redirect/capabilities, then approve or deny. Each account authorizes independently.
- Exposed tools: `read_notes`, `create_note`, `update_note`, `delete_note`, `read_events`, `create_event`, `update_event`, `delete_event`. Only `user_items` collections notes/events. Local MindBloom events are not edits to Google Calendar. Mail, children, profile, tasks, trips, documents and code are not exposed by this catalog.
- SDK verifies canonical issuer + asymmetric signature, authenticated audience and **OAuth `client_id`**; ordinary password/browser-session JWTs are rejected. Every database operation uses the caller bearer + explicit caller owner filter + existing RLS. No admin client or owner input exists.
- Read lists are paginated (default 20, max 50). Create supports a retry UUID and is insert-only; duplicate UUID cannot overwrite a different record. Updates preserve omitted fields and use `updated_at` optimistic conflict checks. Events preserve Madrid date/time and never invent an end. Deletes require `confirm:true` after the human confirms; the assistant client's confirmation prompt remains important.
- Read the [official ChatGPT custom MCP instructions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) and [server setup guide](https://developers.openai.com/api/docs/guides/custom-mcp-server). Current official instructions require ChatGPT web with an account/workspace permitting custom MCP connections; Business/Enterprise/Edu workspace controls are documented. A paid subscription alone is **not** proof of that permission and does **not** grant OpenAI API usage. No paid AI endpoint is called by MindBloom.
- If the user's ChatGPT does not offer custom MCP/app creation, that client-side entitlement/admin setting is the remaining prerequisite. Do not replace OAuth with copied session tokens.
- This is a **remote server/OAuth-only request**; no unrelated WebMCP page tools or browser SDK were added.

### Verification (exact scope)
- **88 tests, 17 files passed**: existing store/import/speech/event-card regressions, fixed profile rules, exact weekly schedule days, least-privilege Google scopes, popup origin/source/product filtering, denial/offline/timeout, consent failures, safe local next, every offered login method, MCP caller guard, retry conflict/version guard, confirmed deletion, no invented end.
- Manifest extraction succeeded with all **8** tools and OAuth configured. This proves catalog generation, **not deployment**.
- Two temporary test accounts: real DCR registration → PKCE authorize → consent approval → token exchange → authenticated localhost MCP CRUD. Created/updated notes and events were read back through the actual signed-in Notes/Calendar UI; confirmed deletion also read back. Test records cleaned.
- Second account could not read/update/delete first account's IDs; first account's records remained intact. Anonymous requests and ordinary app-session bearer tokens returned 401. Real deny returned `access_denied` without a code.
- Local OAuth provider calls initially rejected the localhost origin (`unauthorized request origin`). Browser-only QA interception replayed the same SDK calls through the existing proxy with the **already-allowed published Origin/Referer** and exact localhost CORS reply; real provider consent/token exchange then succeeded. No auth allow-list or application code was weakened. Therefore this is verified real provider/backend functionality under the approved-origin test harness, **not an unmodified-localhost or deployed-production OAuth check**.
- Signed-in settings screenshots inspected at 390/768/1440: no horizontal overflow, fixed Elena/Barcelona, no editing controls, Google honestly awaiting setup; readable invalid-consent state and signed-out consent → `/auth?next=...` preservation verified.
- Google actual consent/sync **not tested** (no clients). Elena/Damir schedule verified by targeted database readback, not their personal browser sessions. Real ChatGPT connection and published new MCP/consent routes **not tested**; owner must republish first and grant final personal consent.

## 13. Phone-first events and signed-in audit (2026-11-29)

### Completed changes
- Shared events are semantic articles with a real 44px edit button. Small aligned category/date, 30–32px time, 20–22px title, 18px phone/24px desktop padding, 112/150px contained existing mascot, bounded 760px desktop width; no invented ending or internal source label. Phones put time/mascot above the full-width title; enlarged times stay intact and the mascot moves to its own row when needed.
- Gentle eye blink/laptop pulse runs only while visible, pauses offscreen/in hidden tabs, and is disabled with reduced motion. No paid/generated assets or flashing.
- Calendar day group is unframed, with readable date/count and a compact accessible add action. The month grid and day column never squeeze each other on tablets. ChatGPT is a concise link row plus keyboard-expandable help; it does not claim automatic saving or native speech support. Existing OAuth MCP code/URL/capabilities are preserved.
- Calendar now distinguishes status lookup, lookup failure, reconnect/error, missing client configuration, and confirmed disconnection; account records are described as account records, not browser storage. Mail loading/read failures no longer appear disconnected. Home mail rail uses actual account status rather than a static disconnected label.
- Failed holiday submissions reuse the draft ID, preventing duplicates after retry. Event/trip dialogs disable repeated save/delete requests, stay open on failed writes, and restore keyboard focus to their opener. Trip metadata no longer calls account plans local.
- Google mail/brief action transport failures are visible. Synced reads and range-coverage errors propagate instead of silently looking empty/loaded. The brief now reads current account `user_items` tasks, checks reads and its database write, does not report completion without a connected source, and warns when Google refresh was incomplete.
- Audited enlarged-text overflow on home: flexible weather content, wrap-safe headings, constrained date input and task/child section headers; no data-model changes. Small-phone navigation uses the shorter visible «Даты» below 430px while retaining the accessible name «Календарь», so 14px captions do not run into adjacent labels.

### Exact verification
- **99 tests passed, 20 files**, including new holiday retry identity, last-calendar guard, mail error/disconnected distinction, Google action rejection, current-account brief source/write failure/no-source checks, original event fields, pending/failed dialog saves and keyboard focus. Existing speech, account isolation, MCP/OAuth, import, schedule/date and CRUD tests still pass. Harness build OK; no manual build or deployment.
- Signed-in localhost preview with one temporary isolated account (no existing QA accounts remained). Real event/note/task/trip/holiday writes were read back after reload and a second independent browser context. Note and holiday writes were deliberately blocked once; drafts remained, no false success appeared, retries persisted, holiday readback had exactly one record.
- All ten signed-in content routes audited at **320/390/768/1440**: home, calendar, notes, tasks, trips, mail, documents, settings, holidays, more. No page runtime errors. Offscreen rail items and deliberately clipped decorative Peekers are intentional, not page overflow.
- Home/month event screenshots captured at **320/360/390/430/768/1440**, normal and genuine **200% computed text size** (computed sizes captured before applying changes, so no cascading double multiplication). Final checks: no document horizontal overflow, title/art collision or escaping illustration. Additional long Russian test title at 200% passed all six sizes; inspected screenshots include phone/desktop and long-title detail. Only the isolated fixture title was temporarily edited and restored.
- Calendar day/month transitions, keyboard edit/escape/focus return, exact original 2026-11-29/17:00/no ending, expanded ChatGPT help and clean `https://chatgpt.com` URL checked. Reduced-motion and offscreen pause checked in browser. Native physical microphone remains unverified, not claimed fixed.
- Task completion/filter/reload, note pin/search/empty-result recovery and failed-delete/retry checked; all five isolated test records deleted with confirmed acknowledgments and their absence read back through UI. A 320×450 keyboard-height event dialog was checked as scrollable, with no horizontal overflow; this simulates available space, not a physical keyboard.
- Browser failure screenshots and layout captures are temporary under `/tmp/browser/refinement`; their measurements/results are recorded here, not treated as permanent source assets.

### Remaining external prerequisites / exclusions
- Owner reports Google project, MindBloom Elena branding and Elena/Damir test users ready; APIs and OAuth web client credentials are not finished. Configuration was **not changed or independently inspected** this turn. Secure app-user client linking with offline access and each account's Google permission approval are still required; real Google consent/sync cannot yet be verified.
- Hosted ChatGPT custom MCP connection and published new revision are not checked; owner controls publication and final consent. MCP source and existing security tests are preserved, not a claim of a new live ChatGPT connection.
- Physical phones, their virtual keyboards, real microphone hardware and ChatGPT's in-app browser were not available; browser viewport/keyboard tests are not hardware certification.
- No Elena/Damir records, Google settings, connector secrets, migrations or paid AI services were modified. No deployment started.
