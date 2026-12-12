# Entities

Schema: [apps/api/src/db/schema/](../apps/api/src/db/schema/).

## Workspace

A workspace is a company or organization. It has members and teams.

## Team

A team is a group inside a workspace that works on one area, for example Engineering or Design. It has its own statuses and issues.

## Diagram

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
  Issue ||--o{ Comment : has
  User ||--o{ Comment : writes
```

## Missing compared to Linear

- [ ] Comment threaded replies and reactions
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
