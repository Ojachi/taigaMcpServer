# Taiga MCP CRUD and protected media

Objective: close connector gaps identified in the live synthetic QA smoke.
Branch: `fix/qa-mcp-reliability` · local-only · verification: `node --test` with simulated responses.

## Specs

- S1 — “agregar las operaciones de edición y eliminación que faltan”: edit known tasks and issues, verify the resulting fields, and delete only an explicitly confirmed record. Surface uncertain outcomes without replaying writes.
- S2 — “resolver la descarga segura”: support verified Taiga attachment metadata for tasks and issues; restrict destinations, credentials and local file writes.
- S3 — “listo, entonces sigamos con eso que mencianos”: deliver in the local fork, with focused and independent checks. No additional live Taiga access or GitHub publication.

## Tasks

- [x] T1 · S1 · inline · `70f3685` · scoped record editing/deletion tools and fixtures; independently verified offline.
- [x] T2 · S2 · inline after delegated read-only research · `4060f4e` · separate signed media transport and safe local destination; independently verified offline.
- [x] T3 · S3 · independent Big Pickle audit · offline suite and stdio discovery through `4060f4e`; live behavior not attempted.

## Log

L1 — “listo, entonces sigamos con eso que mencianos”

L2 — Baseline `4ce9a5f`. Live smoke proved authorized CRUD for two now-deleted test records; parts required direct API calls. The attachment host was not contacted and no download scheme was assumed. Rough forecast: two local code slices, approximately 250–350 changed lines each including tests and notes; this is not a PR plan. Big Pickle is researching the media contract while the parent handles CRUD.

L3 — Big Pickle confirmed the official attachment path: authenticated metadata, followed by an anonymous GET to the signed URL. The candidate requires HTTPS and an exact allowed origin, sends no bearer or cookie to media, refuses redirects, bounds the body and never overwrites local files. Separate media origins require explicit configuration.

L4 — Observed RED for seven new record checks and five initial download checks. After implementation, the offline suite passed 34/34 (including the stdio handshake); existing unit checks passed 11/11 and quick smoke registered 55 tools. `git diff --check` clean. No Taiga account or media service contacted during implementation.

L5 — Independent scratch audit confirmed 34/34 offline, 11/11 existing, and 55 registered tools. Baseline and candidate pass the same 13 unaffected pagination/task read tests. No scoped functional blocker found. Documented the opt-in in `.env.example`; did not change live connector settings.

L6 — Local code commits `70f3685` and `4060f4e` preserve separate rollback boundaries for record writes and attachment transport. Native review preflight returned `immutable_review_transport_unsupported` with `not_started`; review mode was left unchanged. No publication. Live proof requires separate authorization for a disposable record and the protected media origin.
