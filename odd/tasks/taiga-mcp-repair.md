# Taiga MCP repair

Objective: reliable local QA connector for task and issue reads and ordinary writes.
Branch: `fix/qa-mcp-reliability` · delivery: local only, `ask-on-risk` · runner: `node --test` with deterministic fixtures, existing offline tests when available.

## Specs

- S1 — “el tema de ver las cosas”: resolve tasks unambiguously by reference or internal ID and return complete relevant lists, history and attachments, or report failure instead of presenting partial results as complete.
- S2 — “tmabien cosas de post”: verify ordinary task and issue writes with controlled fixtures; do not copy unproven features or exercise writes against a live instance.
- S3 — “dejar ese mcp funcionando bien”: run regression checks and a local MCP handshake if dependencies are available. Document what was and was not validated; do not publish changes.
- S4 — “utiliza pues agentes, primero plena bien lo que haras osea solo pensar”: plan before changing source and use a verified lower-cost model for bounded delegated work.

## Tasks

- [x] T1 · S1 · inline · `723a346` · pagination RED/GREEN and independent differential audit; 11 existing unit checks and registration smoke pass.
- [x] T2 · S1/S3 · inline after T1 · `3a93c1e` · task reads, history, attachments and MCP registration; independent offline audit verified the behavior.
- [x] T3 · S2/S3 · inline after T2 (shared service and tool registry) · `3a93c1e` · versioned task transition and issue creation readback; independent offline audit verified single writes and no blind retries.
- [x] T4 · S3/S4 · independent verification of `3a93c1e` · local stdio handshake and focused/baseline results observed; external connection not attempted.

## Log

L1 — “Si pues seria dejar ese mcp funcionando bien, por ejemplo ese tema de ver las cosas, tmabien cosas de post y asi, entonces si dale , basicametnte arregloa, utiliza pues agentes, primero plena bien lo que haras osea solo pensar, luego entonces si le dices a los agentes con otros modelos mas baratos, como puede ser bigpickle de opencode free o deepseek flash de deepseek, para no gastar usos de chatgpt.”

L2 — Baseline `77fc95e`; the historical Hermes snapshot is not a Git checkout. Big Pickle mapped gaps in shared pagination and task tool registration. Do not use the legacy integration, pagination or full runners against any ambient Taiga instance. Forecast is provisional; paginate first, then assess the remaining slices against measured changes.

L3 — T1 RED: five failures and one passing compatibility test on the baseline. GREEN: all six dependency-free tests passed. An independent Big Pickle audit reproduced the results in scratch and verified unaffected output and status apart from timing. Aligned the legacy limit test with the incomplete-results error without running its live suite.

L4 — The workspace has no installed dependencies. An offline install attempt did not succeed; the lockfile resolves to `registry.npmjs.org`. Await authorization to retrieve the pinned dependencies without credentials or install scripts before dependency-bearing checks. No remote writes or live Taiga calls.

L5 — The user authorized the pinned registry download without credentials or install scripts. Installed 93 locked packages using a cleared environment. The existing unit runner passed 11 checks; the quick registration smoke exited 0. No live Taiga tests ran.

L6 — Native review preflight for T1 returned `immutable_review_transport_unsupported` with `not_started`. No review approval, lineage or mode change. Local implementation and ordinary proof remain separate from any delivery decision.

L7 — Observed RED for six initial read tests, seven write tests and the destination-status test. Candidate GREEN: `node --test --test-reporter=tap test/*Offline.test.js` 21/21 (includes child stdio handshake); `node test/unitTest.js` 11/11; `node test/quickTest.js` exit 0; `git diff --check` clean. Verification used no live Taiga, credentials or publishing. Scope still excludes wiring integrations or testing a deployed instance.

L8 — Big Pickle independently reproduced 21/21 QA, 11/11 existing unit checks and local registration of 51 tools, versus 46 on the baseline. Unaffected pagination behavior passed on both trees. Normal fixture probes found no scoped blocker. Creation with no explicit metadata still trusts the POST response; uncertain task readback does not retry. No evidence of live Taiga compatibility is claimed.

L9 — The local QA work unit keeps the read and write tests together with the shared service and tool registry changes. No PR or publishing was authorized. The next separate action is an explicitly scoped read-only connection test, followed later by a user-approved write on a disposable item if needed.

L10 — Native preflight of the final committed candidate returned `immutable_review_transport_unsupported` with `not_started`. Receipt review was not performed, and the user-owned mode and remote state were not changed. This does not invalidate the observed local functional checks.
