# Taiga MCP repair

Objective: reliable local QA connector for task and issue reads and ordinary writes.
Branch: `fix/qa-mcp-reliability` · delivery: local only, `ask-on-risk` · runner: `node --test` with deterministic fixtures, existing offline tests when available.

## Specs

- S1 — “el tema de ver las cosas”: resolve tasks unambiguously by reference or internal ID and return complete relevant lists, history and attachments, or report failure instead of presenting partial results as complete.
- S2 — “tmabien cosas de post”: verify ordinary task and issue writes with controlled fixtures; do not copy unproven features or exercise writes against a live instance.
- S3 — “dejar ese mcp funcionando bien”: run regression checks and a local MCP handshake if dependencies are available. Document what was and was not validated; do not publish changes.
- S4 — “utiliza pues agentes, primero plena bien lo que haras osea solo pensar”: plan before changing source and use a verified lower-cost model for bounded delegated work.

## Tasks

- [x] T1 · S1 · inline · pagination RED/GREEN and independent differential audit; 11 existing unit checks and registration smoke pass.
- [ ] T2 · S1/S3 · inline after T1 · task reads, history, attachments and MCP registration; verify through mock endpoint fixtures.
- [ ] T3 · S2/S3 · pending read seam · selective issue/task writes and readback/error tests; no live credentials.
- [ ] T4 · S3/S4 · independent verification when required by change risk · baseline and focused results, local handshake, run instructions.

## Log

L1 — “Si pues seria dejar ese mcp funcionando bien, por ejemplo ese tema de ver las cosas, tmabien cosas de post y asi, entonces si dale , basicametnte arregloa, utiliza pues agentes, primero plena bien lo que haras osea solo pensar, luego entonces si le dices a los agentes con otros modelos mas baratos, como puede ser bigpickle de opencode free o deepseek flash de deepseek, para no gastar usos de chatgpt.”

L2 — Baseline `77fc95e`; the historical Hermes snapshot is not a Git checkout. Big Pickle mapped gaps in shared pagination and task tool registration. Do not use the legacy integration, pagination or full runners against any ambient Taiga instance. Forecast is provisional; paginate first, then assess the remaining slices against measured changes.

L3 — T1 RED: five failures and one passing compatibility test on the baseline. GREEN: all six dependency-free tests passed. An independent Big Pickle audit reproduced the results in scratch and verified unaffected output and status apart from timing. Aligned the legacy limit test with the incomplete-results error without running its live suite.

L4 — The workspace has no installed dependencies. An offline install attempt did not succeed; the lockfile resolves to `registry.npmjs.org`. Await authorization to retrieve the pinned dependencies without credentials or install scripts before dependency-bearing checks. No remote writes or live Taiga calls.

L5 — The user authorized the pinned registry download without credentials or install scripts. Installed 93 locked packages using a cleared environment. The existing unit runner passed 11 checks; the quick registration smoke exited 0. No live Taiga tests ran.
