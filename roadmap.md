# Requested redesign
# Phone-first event refinement and signed-in audit
- [x] Refine shared event composition, contained animated mascot, reduced motion/offscreen pause; compact calendar grouping and ChatGPT help.
- [x] Audit signed-in controls, account-storage claims, save/retry, OAuth feedback and date navigation; fix concrete defects without personal writes.
- [x] Verify 320/360/390/430/768/1440 and 200% text, isolated persistence paths; document blockers and commit without publishing.

- [x] Compact family planner and display-first editor; compatible single school window.
- [x] Elena-only club correction, school windows, demo off; verify cloud readback.
- [x] Simplify settings and notebook UI.
- [x] Correct speech lifecycle, final-result handling, and actionable failure fallback.
- [x] Regression tests and signed-in screenshots at 390/768/1440; document limits.

# Event-card visual correction
- [x] Compact shared card with contained existing art and no missing-end/source clutter.
- [x] Verify home/calendar at 360/390/768/1440, long titles at 200% text, and edit opening without data writes.
- QA: signed-in preview with intercepted read-only event fixtures; 12 layout checks plus 12 doubled-text checks, keyboard edit opens original fields, no runtime errors or data writes. Event regression: 7 tests pass; automatic build OK. Not published.

# Authorized account/settings/integration changes
- [x] Merge provided weekly children schedule into Elena and Damir only; verified equal weekly arrays, zero duplicate clubs, all requested times, no user_items transfers.
- [x] Fixed Elena name and Barcelona weather; removed editing controls, compact settings/integrations.
- [x] Verified exact Google read-only setup blockers; hardened per-user OAuth errors without workspace data.
- [x] Activated managed OAuth/DCR; built and tested eight account-scoped notes/events MCP tools with real consent and two-account isolation.
- [x] 88 tests passed, signed-in UI checks at 390/768/1440, handoff results documented; no publication.
- [ ] Google connection/sync: owner reports branding and two test users ready; APIs/OAuth client credentials and linked app-user clients still pending, then each user consents. Config not touched in this build.
- [ ] ChatGPT hosted connection: blocked until owner republishes and a ChatGPT account with custom MCP access approves its own MindBloom connection.
