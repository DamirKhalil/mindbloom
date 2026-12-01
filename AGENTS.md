<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Cabinet data (notes, tasks, events, trips, holidays → `user_items`; settings, kids → `user_docs`) lives in the signed-in account with owner-only RLS; `src/lib/store.ts` keeps an in-memory copy and writes every change through (diff-based). Why: data must follow the user across devices.
- `useView()` shows account records only; keep legacy demo fixtures out of normal screens and stored data.
- Dates are "YYYY-MM-DD" keys in Europe/Madrid via `src/lib/dates.ts`; never use raw `new Date()` math for calendar days.
- Home follows the user-approved mockup: navy sidebar, wavy lime hero (`SproutBody` + `SproutFace` in `sprout.tsx`, pupils follow `.mb-cta`), lilac/sky stat cards, rail "Всё под рукой" with art `src/assets/art-*.png` redrawn from the mockup; other secondary art is `peeker.tsx`. No square sticker images, no portraits of people — user rejected both.
- Buttons use `.mb-btn` (+ `-primary` navy, `-light`, `-danger`) in `src/styles.css`; font is Inter 17px/1.5 — keep captions ≥14px and avoid tight tracking (user found earlier type unreadable).
- Never store identity documents in browser storage; Documents stays read-only until a secure store exists.
- Home section rail (`section-rail.tsx`): scroll-snap + prev/next + tabs + indicator, never autoplay.
- Home-screen icons are rasterized from `public/icons/icon.svg` (lime face, full-bleed, key parts inside the maskable 80% circle); manifest at `public/manifest.webmanifest`. No service worker — offline is not offered.
- Cabinet pages live under `src/routes/_authenticated/` (client-only gate → `/auth`); OAuth consent, metadata and MCP transport are public routes, but MCP verifies delegated OAuth before tools run.
- Google data uses per-user App User Connectors (`google_mail`, `google_calendar`), never workspace connections; connection keys are AES-encrypted in `app_user_connections` (service-role only). Sync/brief logic lives in `src/lib/google.server.ts`, read-only (gmail.readonly, calendar.readonly), max 20 recent mails, metadata only.
- Synced/brief tables are owner-SELECT only; writes happen server-side. Email text is untrusted and only quoted into the AI prompt.
- Briefs read current `user_items` tasks, check source/read/write failures, and acknowledge only a persisted result; why: deprecated task tables and silent errors must not produce a false completed day.
- Daily brief runs from the hourly managed schedule `/api/public/jobs/daily-brief` (cron auth helper), per user at their chosen Madrid hour, only when enabled and connected — never a client timer.
- Legacy browser blob `mindbloom:v1` is only *offered* for import (banner); after confirm/decline `mindbloom:v1:import-done:<uid>` is set and it never reruns; another `mindbloom:v1:owner` blocks it. Insert-only, blob never modified. `cloud_*` tables deprecated.
- Store saves are serialized, diff(acked→current), awaitable: callers toast/close only on `true`; failures keep the edit on screen with a retry bar; a generation counter discards async work from a previous session; focus refresh only when nothing is unsaved.

- No AI Gateway/paid AI calls: the daily brief is rule-based from synced rows; dictation goes through the user's own ChatGPT via a plain https://chatgpt.com link (no data in URL, no auto-save).
- Weather: Open-Meteo browser fetch (`src/lib/weather-client.ts`; shared server 429 quota), fixed profile config (no geolocation), 12–17/18–22 Europe/Madrid, honest 16-day horizon.
- Children's schedule is the `kids` doc, edited with the form `kids-editor.tsx` (no JSON in normal UI), validated by `kidsSchema`; never seeded or bundled. School holidays stay in `holidays` and hide lessons, not clubs.
- Google Calendar sync is range-based: default today-1..+14, plus on-demand `syncRange` (≤62 days, within ±1 year) for the viewed month; each range replaces only its own days and is recorded in `synced_ranges`, so unloaded ranges show an explicit "not loaded" state.
- Notes quick entry: one textarea, title derived by `deriveNote` (first sentence, ≤60 chars) — a plain rule, never presented as ChatGPT; voice = browser SpeechRecognition when present (else keyboard dictation), never a paid speech API.
- Speech sessions live in `src/lib/speech.ts`: native onstart confirms listening, indexed finals deduplicate, stop awaits onend with bounded timeouts; why: optional webview services fail independently of microphone permission.
- Child school windows are defaulted in `kidsSchema`; preserve legacy subject fields but display their saved order without times. Shared `ChildPlan` keeps home and settings consistent.
- Trips "Найти поездку" only opens a Google Flights search URL with user params; no prices/offers or paid fare APIs in-app.
- Shared EventCard is an article with a dedicated 44px edit button, container-responsive time/art/title tracks and contained EventArt; why: text stays readable without button SVG sizing affecting the mascot. Mascot motion pauses offscreen, in hidden tabs and with reduced motion.
- MCP in src/lib/mcp uses delegated OAuth with client_id and caller RLS on user_items; never admin. Updates use version guards and deletes require confirmation, to preserve account isolation and concurrent edits.
