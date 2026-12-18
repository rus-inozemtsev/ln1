# Organization membership

A user can be a member of many organizations, and an organization has many members.
`OrganizationMembership` links them and holds the member's role: `owner`, `admin` or `member`.
`Organization.userId` stays the owner's id.

```mermaid
erDiagram
  User ||--o{ OrganizationMembership : has
  Organization ||--o{ OrganizationMembership : has
```

Schema: [organization-membership.ts](../apps/api/src/db/schema/organization-membership.ts).

## Rules

- Creating an organization creates an `owner` membership for its creator.
- After sign-in the user sees every organization they have a membership in.
- A user without a membership in an organization cannot read or change it.
- Only the `owner` can delete an organization; its teams, issues, documents and invites go with it.
- Deleting an organization or a user deletes their memberships (foreign keys are on).
- Members join by [invite](0300-invites.md) and get the `admin` role.
