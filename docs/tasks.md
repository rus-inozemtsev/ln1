# Tasks

Schema: [task.ts](../apps/api/src/db/schema/task.ts).

## Dead ends and findings

- Filled when a task is closed, both optional, in Markdown:
  - dead ends: approaches that did not work, and why
  - findings: non-obvious facts a later task can use
- Set through the API and MCP only; the app does not show them yet.

## Search

- Full-text search over an organization's team tasks:
  - title
  - description
  - dead ends
  - findings
- Only organization members can search; personal tasks are not included.
- Matches other word forms in Russian and English.
- Returns the 20 best matches.
