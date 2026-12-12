# Issue

Page `/[workspaceId]/[teamId]/[issueId]`. Every field is edited in place and saved without a save button:

- Title: saved on blur or Enter.
- Status: a select of the team's statuses, or no status.
- Assignee: searches the workspace members by name or email as you type; clearing it leaves the issue unassigned.
- Description: a Markdown editor, saved a second after typing stops and on blur. Pasted or dropped files are uploaded; see [Issue](../0100-enteties.md#issue).

Below are the issue's comments, oldest first, and a form for a new one.
