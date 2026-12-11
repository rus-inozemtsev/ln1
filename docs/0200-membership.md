# Membership

A user can be a member of many workspaces, and a workspace has many members.
`Membership` links them.

```mermaid
erDiagram
  User ||--o{ Membership : has
  Workspace ||--o{ Membership : has
```

Schema: [membership.ts](../apps/api/src/db/schema/membership.ts).

## Rules

- Creating a workspace creates an `owner` membership for its creator.
- After sign-in the user sees every workspace they have a membership in.
- A user without a membership in a workspace cannot read or change it.
