# User Initialization

Planned design: on every login, user initialization runs if it is required.

```mermaid
flowchart TD
    A["User signs in"] -->|"success"| B["better-auth creates session"]
    B -->|"triggers"| C["databaseHooks.session.create.after"]
    C --> D{"User initialized?"}
    D -->|"no"| E["Run user initialization procedure"]
    D -->|"yes"| F["Login completes"]
    E --> F
```

## Procedure

The procedure changes often, so there is no stored "initialized" flag. On every login it checks each step and does only what is missing, so running it again is always safe. These checks are cheap and run once per login.

Steps:

1. **Workspace.** If the user owns no workspace (`workspace.userId = user.id`), create one with the title `My workspace`.

## Rules

- **Where:** better-auth `databaseHooks.session.create.after` in `apps/api/src/lib/auth.ts` calls the procedure. The procedure itself lives in its own file in `apps/api/src/lib/`.
- **Concurrency:** run the checks and inserts in one transaction that first locks the user row (`SELECT ... FOR UPDATE`). This stops two parallel logins from creating two workspaces.
- **Failure:** log the error and let the login complete. The next login retries.
- **New steps:** add them to the list above. Each step must check before it creates.
