# Data Structure

## Common properties

Every entity has `id`, `createdAt` and `updatedAt`. `user` and `title` mean the same thing on every entity that has them.

| Property | Meaning |
| --- | --- |
| `id` | UUIDv7, stored in a native Postgres `uuid` column (16 bytes). Never a numeric auto-increment. |
| `createdAt` | When the entity was created. |
| `updatedAt` | When the entity was last changed. |
| `user` | Always the ID of the owner, the user who created the entity. |
| `title` | Always the field shown in lists. |

## Database schema

Tables and relations as defined in `apps/api/src/db/schema/`.

```mermaid
erDiagram
    user ||--o{ session : "has"
    user ||--o{ account : "has"
    user ||--o{ workspace : "owns"
    workspace ||--o{ team : "contains"
    team ||--o{ issue : "owns"
    team ||--o{ status : "has"
    user ||--o{ issue : "creator"
    user |o--o{ issue : "assignee"
    status |o--o{ issue : "status"

    user {
        id text PK "-"
        name text "-"
        email text UK "-"
        email_verified boolean "-"
        image text "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
    session {
        id text PK "-"
        expires_at timestamp "-"
        token text UK "-"
        created_at timestamp "-"
        updated_at timestamp "-"
        ip_address text "-"
        user_agent text "-"
        user_id text FK "-"
    }
    account {
        id text PK "-"
        account_id text "-"
        provider_id text "-"
        user_id text FK "-"
        access_token text "-"
        refresh_token text "-"
        id_token text "-"
        access_token_expires_at timestamp "-"
        refresh_token_expires_at timestamp "-"
        scope text "-"
        password text "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
    verification {
        id text PK "-"
        identifier text "-"
        value text "-"
        expires_at timestamp "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
    workspace {
        id uuid PK "-"
        title text "-"
        user_id text FK "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
    team {
        id uuid PK "-"
        title text "-"
        workspace_id uuid FK "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
    status {
        id uuid PK "-"
        title text "-"
        team_id uuid FK "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
    issue {
        id uuid PK "-"
        title text "-"
        description text "-"
        status_id uuid FK "-"
        team_id uuid FK "-"
        creator_id text FK "-"
        assignee_id text FK "-"
        created_at timestamp "-"
        updated_at timestamp "-"
    }
```