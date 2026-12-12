# Workspace membership

A user can be a member of many workspaces, and a workspace has many members.
`WorkspaceMembership` links them and holds the member's role: `owner`, `admin` or `member`.
`Workspace.userId` stays the owner's id.

```mermaid
erDiagram
  User ||--o{ WorkspaceMembership : has
  Workspace ||--o{ WorkspaceMembership : has
```

Schema: [workspace-membership.ts](../apps/api/src/db/schema/workspace-membership.ts).

## Rules

- Creating a workspace creates an `owner` membership for its creator.
- After sign-in the user sees every workspace they have a membership in.
- A user without a membership in a workspace cannot read or change it.
- Deleting a workspace or a user deletes their memberships (foreign keys are on).
- Any member can add an existing user by email on `/{workspaceId}/settings/membership`; the added user gets the `admin` role.
