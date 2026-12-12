# Entities

A user joins workspaces through `WorkspaceMembership`. A workspace has teams, a team has statuses and issues. An issue has a creator, an optional assignee and an optional status.

Schema: [apps/api/src/db/schema/](../apps/api/src/db/schema/).

```mermaid
erDiagram
  User ||--o{ WorkspaceMembership : has
  Workspace ||--o{ WorkspaceMembership : has
  Workspace ||--o{ Team : has
  Team ||--o{ Status : has
  Team ||--o{ Issue : has
  Status |o--o{ Issue : has
  User ||--o{ Issue : creates
  User |o--o{ Issue : "assigned to"
```

## Missing compared to Linear

- [ ] Comment: on an issue, threaded replies, reactions
- [ ] File uploads in descriptions and comments
- [ ] Attachment: external link on an issue (PR, URL)
- [ ] Project: workspace-level, many teams, lead, status, dates; one project per issue
- [ ] Project milestone and project update
- [ ] Label: workspace or team, many per issue
- [ ] Team membership
- [ ] Team key and issue number (ENG-123)
- [ ] Status type (triage, backlog, unstarted, started, completed, canceled), position, color; issue always has a status
- [ ] Issue priority, estimate, due date
- [ ] Sub-issues
- [ ] Cycle
- [ ] Issue relation: blocks, related, duplicate
- [ ] Issue history
- [ ] Initiative
- [ ] Document
- [ ] Notification
- [ ] Favorite
- [ ] Custom view
- [ ] Template
