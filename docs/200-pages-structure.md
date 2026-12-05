# Pages Structure

Planned design: the app has six pages. Creating a team, an issue or a status, editing an issue, and editing or deleting a status, happen in modals (team on the workspace page, creating an issue on the team page, editing an issue on the issue page, status on the statuses settings page).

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
    D -->|"clicks Edit"| MIE(["<b style='color:#b45309'>Edit issue modal</b><br/>same URL, overlay"])
    MIE -->|"cancels, closes the modal or issue is saved"| D
    C -->|"clicks Settings"| S["<b style='color:#0369a1'>Team settings page</b><br/>/[workspaceId]/[teamId]/settings"]
    S -->|"clicks Back to team"| C
    S -->|"clicks Statuses"| ST["<b style='color:#0369a1'>Statuses settings page</b><br/>/[workspaceId]/[teamId]/settings/statuses"]
    ST -->|"clicks Back to settings"| S
    ST -->|"clicks Create status"| MSC(["<b style='color:#b45309'>Create status modal</b><br/>same URL, overlay"])
    MSC -->|"cancels, closes the modal or status is created"| ST
    ST -->|"clicks Edit on a status"| MSE(["<b style='color:#b45309'>Edit status modal</b><br/>same URL, overlay"])
    MSE -->|"cancels, closes the modal or status is saved"| ST
    ST -->|"clicks Delete on a status"| MSD(["<b style='color:#b45309'>Delete status modal</b><br/>same URL, overlay"])
    MSD -->|"cancels, closes the modal or status is deleted"| ST
```

## URL schema

| Page | URL | Contents |
| --- | --- | --- |
| Main page | `/` | List of the user's workspaces |
| Workspace page | `/[workspaceId]` | List of teams and a "Create team" button |
| Create team modal | `/[workspaceId]` (overlay, no URL of its own) | "Create team" form, shown over the workspace page |
| Team page | `/[workspaceId]/[teamId]` | List of issues (title and status, or "No status"), a "Settings" button and a "Create issue" button |
| Team settings page | `/[workspaceId]/[teamId]/settings` | List of the team's settings pages (for now only Statuses) |
| Statuses settings page | `/[workspaceId]/[teamId]/settings/statuses` | List of the team's statuses, each with "Edit" and "Delete" buttons, and a "Create status" button |
| Create status modal | `/[workspaceId]/[teamId]/settings/statuses` (overlay, no URL of its own) | "Create status" form (title), shown over the statuses settings page |
| Edit status modal | `/[workspaceId]/[teamId]/settings/statuses` (overlay, no URL of its own) | "Edit status" form (title), prefilled, shown over the statuses settings page |
| Delete status modal | `/[workspaceId]/[teamId]/settings/statuses` (overlay, no URL of its own) | Confirmation to delete the status; issues with this status are left without a status |
| Create issue modal | `/[workspaceId]/[teamId]` (overlay, no URL of its own) | "Create issue" form (title, description), shown over the team page |
| Issue page | `/[workspaceId]/[teamId]/[issueId]` | The issue: title, status and description, and an "Edit" button |
| Edit issue modal | `/[workspaceId]/[teamId]/[issueId]` (overlay, no URL of its own) | "Edit issue" form (title, description, status select with the team's statuses or "No status"), prefilled, shown over the issue page |
