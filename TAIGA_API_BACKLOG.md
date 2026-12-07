# Taiga API coverage backlog

The connector covers the task and issue workflows exercised in the QA pilot.
Keep these expansions as follow-up work, not prerequisites for local use or
permission to enable, deploy, or publish the connector.

**Inventory baseline:** `fe2ec31` registers 56 MCP tools in 12 categories.
The [Taiga API reference](https://docs.taiga.io/api.html#endpoints-summary)
lists 372 method-and-path combinations. These counts are not a coverage
percentage: a tool can combine several API calls or expose only part of an
operation. Live smoke tests covered selected task and issue flows, not every
registered tool or Taiga deployment.

## Start here when expanding QA coverage

- [ ] **User story by visible reference.** Resolve `#ref` within the selected
  project and return the internal ID for related tasks and attachments.
- [ ] **Full change history.** Expose a paginated timeline by record type and
  internal ID. Keep it distinct from `listComments`.
- [ ] **Useful list filters.** Add applicable sprint, state, assignee and tag
  filters for stories, tasks and issues; add severity, priority and type for
  issues. Preserve existing calls and reuse the advanced search where suitable.
- [ ] **Read-only project metadata.** Let QA look up available states,
  severities, priorities, types and assignees before proposing changes, without
  granting permission to change the project configuration.

## Broader API coverage

| Area | Deferred work |
| --- | --- |
| Work items | General story edits and deletion; backlog ordering and bulk moves; custom attributes and values; watchers, votes and stars where supported. |
| Sprints, epics and wiki | Sprint edits, closure and deletion; remaining epic lifecycle operations; wiki history, version recovery and related attachment support. |
| History and attachments | Comment revisions and restoration; stronger project/record binding on legacy comment writes; attachment metadata edits and remaining owner types. |
| Project administration | Projects and modules, memberships and invitations, roles and permissions, templates, points, states, and other project settings. |
| Accounts and integrations | User administration, application tokens, webhook management, notification policies, import/export and importers. |

## Verification and delivery

- [ ] Check each new tool against an official API operation and use offline
  fixtures for its success and failure paths. Keep live smoke tests separately
  authorized and limited to disposable records.
- [ ] Record the attachment deletion input change before publishing:
  `deleteAttachment` now requires project, owner type and ID, attachment ID,
  and exact filename. ID-only calls are no longer accepted.
- [ ] Resolve the pre-existing legacy attachment test mismatch (`Should reject
  missing filePath`) against the supported file-path and Base64 upload modes.

Remote MCP transport is a separate deployment decision, not part of Taiga API
coverage. The current entry point uses `stdio`; hosting it for network clients
requires a remote transport and an explicit access and credentials design.
