# Pages Structure

Planned design: the app has four pages, and creating a team or an issue happens in a modal (team on the workspace page, issue on the team page).

```mermaid
flowchart TD
    A["<b style='color:#0369a1'>Main page</b><br/>/"] -->|"clicks a workspace"| B["<b style='color:#0369a1'>Workspace page</b><br/>/[workspaceId]"]
    B -->|"clicks Create team"| M(["<b style='color:#b45309'>Create team modal</b><br/>same URL, overlay"])
    M -->|"cancels or closes the modal"| B
    M -->|"team is created"| C["<b style='color:#0369a1'>Team page</b><br/>/[workspaceId]/[teamId]"]
    B -->|"clicks a team in the list"| C
    C -->|"clicks Create issue"| MI(["<b style='color:#b45309'>Create issue modal</b><br/>same URL, overlay"])
    MI -->|"cancels or closes the modal"| C
    MI -->|"issue is created"| D["<b style='color:#0369a1'>Issue page</b><br/>/[workspaceId]/[teamId]/[issueId]"]
    C -->|"clicks an issue in the list"| D
```

## URL schema

| Page | URL | Contents |
| --- | --- | --- |
| Main page | `/` | List of the user's workspaces |
| Workspace page | `/[workspaceId]` | List of teams and a "Create team" button |
| Create team modal | `/[workspaceId]` (overlay, no URL of its own) | "Create team" form, shown over the workspace page |
| Team page | `/[workspaceId]/[teamId]` | List of issues and a "Create issue" button |
| Create issue modal | `/[workspaceId]/[teamId]` (overlay, no URL of its own) | "Create issue" form (title, description), shown over the team page |
| Issue page | `/[workspaceId]/[teamId]/[issueId]` | The issue: title and description |
