# Taiga QA capability completion

Objective: close remaining gaps in the demonstrated Coagronet QA flow before connecting the MCP.
Branch: `fix/qa-mcp-reliability` · local only · verification: `node --test` with simulated inputs.

## Specs

- S1 — “continuemos con todas las funcionalidades del mcp”: cover the remaining operations from the demonstrated QA workflow, not all Taiga endpoints. In particular, create a standalone task in the intended open sprint without a REST fallback.
- S2 — “cuando este lisot si configuramos y conectamos el mcp”: keep the project connector disabled during development. The approved keyring username update does not authorize live checks, deployment, or publication.

## Tasks

- [x] T1 · S1 · inline · `ae42404` · `createTaskInSprint`; passed focused, suite and independent scratch checks.
- [x] T2 · S1/S2 · `a37b687` · Big Pickle read-only map, then inline · attachment removal passed independent verification for all three owner types.
- [x] T3 · S1/S2 · offline checks and independent audit through `a37b687`; scoped live verification remains separate.

## Log

L1 — “por ahora solo configuremos el nuevo correo, y continuemos con todas las funcionalidades del mcp, cuando este lisot si configuramos y conectamos el mcp, que eso toca siempre que lo quiera usar pues prenderlo no? si eso lo subo a un vpc y lo dejo corriendo alla, funciona?”

L2 — Baseline `51af816`. Keyring username updated and verified locally; password and disabled connector unchanged. Big Pickle is mapping remaining gaps other than sprint task creation. No live Taiga or media calls, connector activation, GitHub publication, or VPC work authorized.

L3 — The new tool validates project, internal sprint ID and reviewed name, open state, and the selected task status before creating once. The readback confirms the sprint, absence of a parent story and the requested fields; ambiguous outcomes do not replay. RED: five focused fixtures failed on the baseline. GREEN: 39/39 offline checks (including stdio discovery), 11/11 existing unit checks, quick check with 56 tools, and clean `git diff --check`. No live operations.

L4 — Independent T1 audit confirmed 5/5 focused checks, stdio discovery, and 11/11 existing unit checks on baseline and candidate. The original story-linked task tool retains its required user-story input. Mapping found a separate attachment-deletion gap: the original tool hardcodes the issue route, even though other attachment operations support tasks and stories. Four new T2 fixtures reproduced this gap offline. HTTP transport for hosting remains out of scope.

L5 — T2 now identifies attachments by project, owner type, internal owner ID, attachment ID and exact approved name before a single DELETE; it verifies absence and reports uncertain outcomes without replay. GREEN: 43/43 offline, 11/11 existing unit, quick check with 56 tools, clean whitespace. The separate legacy `node test/attachmentTest.js` has the same one failure on baseline `ae42404` and candidate (`Should reject missing filePath`; 66 assertions pass in both). No live Taiga or media calls.

L6 — Independent T2 audit passed the 11 selected attachment/stdio checks; the 7 unaffected download and stdio checks also passed on the baseline. Schema and fixture checks confirmed incomplete or mismatched identity cannot reach the DELETE. ID-only input is intentionally rejected and documented; note the breaking change before publication. No publication or rollout authorized. The next proof is an authorized disposable task test: sprint creation, update, attachment deletion, and final cleanup.

L7 — Change commits `ae42404` and `a37b687` preserve independent rollback boundaries. Native review reported `immutable_review_transport_unsupported` with `not_started`. No native approval and no mode, connector, password, or remote state change. The authorized local keyring username update was verified separately.
