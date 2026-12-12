# Issue

Page `/[workspaceId]/[teamId]/[issueId]`. Every field is edited in place and saved without a save button:

- Title: saved on blur or Enter.
- Description: a Markdown editor, saved a second after typing stops and on blur. Pasted or dropped files are uploaded; see [Issue](../0100-enteties.md#issue).
- Status, assignee and project, below the description: side by side on desktop, stacked on mobile.
  - Status: a select of the team's statuses, or no status.
  - Assignee: searches the workspace members by name or email as you type; clearing it leaves the issue unassigned.
  - Project: a select of the projects that include the team, or no project.

Below are the issue's comments, oldest first, and a form for a new one.
