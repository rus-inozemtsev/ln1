# Notifications

One page with three addresses, each opened from "Notifications" in the sidebar. Entity: [Notification](../0100-enteties.md#notification).

- `/[workspaceId]/notification`: the workspace's notifications, its teams' included.
- `/[workspaceId]/[teamId]/notification`: one team's notifications.
- `/[workspaceId]/personal/notification`: all of the user's notifications from every workspace.

The list shows the newest 100, newest first. Each row has the text, the date and time, and opens its link when it has one. The personal list also names the workspace, and the personal and workspace lists name the team.

- New issue: "New issue: <issue title>", linking to the issue.
- New comment: "New comment on <issue title>", linking to the comment (`#comment-<id>`). The issue page scrolls to it.

## Unread

Next to each "Notifications" item the sidebar shows how many unread notifications that list has, refreshed every 30 seconds. Opening a list marks everything it shows as read. Unread rows keep a blue dot until the list is loaded again.
