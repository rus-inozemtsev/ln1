# Entities

Schema: [apps/api/src/db/schema/](../apps/api/src/db/schema/).

## Workspace

A workspace is a company or organization. It has members and teams.

## Team

A team is a group inside a workspace that works on one area, for example Engineering or Design. It has its own statuses and issues.

## Project

A project is a larger piece of work in a workspace, for example a launch. It has a title, an optional lead and one or more teams working on it. The lead is a workspace member; a new project is led by its creator unless another member or nobody is picked.

## Status

A status is a column of the team's board, for example Todo or Done. The team orders its statuses; the board shows its columns in that order.

## Issue

An issue is a task in a team. It has a title, a Markdown description, an optional status, an optional assignee and an optional project.

- The assignee is a member of the workspace. A new issue is assigned to its creator unless another member or nobody is picked.
- The project must include the issue's team. Removing a team from a project takes that team's issues out of it.
- Issues have an order within their team, shared by the team's list and board. A new issue goes last.
- Files pasted or dropped into a description or a comment are stored in RustFS (S3-compatible storage); the Markdown keeps only a link. Only workspace members can open the file. A file whose link is removed from a description is deleted.

## Comment

A comment is a Markdown message on an issue by a user, listed oldest first.

## Folder

A folder holds documents and other folders, nested to any depth. It belongs either to a workspace, for its members, or personally to one user, who sees it in every workspace. A subfolder belongs to the same owner as its parent. Deleting a folder deletes its subfolders and documents.

## Document

A document is a Markdown page with a title, in a folder or at the top level. Like a folder, it belongs either to a workspace or personally to one user, the same as its folder.

## Telegram chat

A Telegram chat is a group in Telegram where the ln1 bot works for a workspace or for one of its teams. A workspace has at most one chat, and so does each team. A chat belongs to one workspace or one team, never to two. Only workspace owners and admins link and unlink chats. When an issue is created in a team, a link to it is posted to the team's chat.

## Notification

A notification tells one user that something happened. It may belong to a workspace or to one of its teams, and links to what happened. It is unread until the user opens a list that shows it. When an issue is created or commented on, every member of the workspace, the author included, gets a notification. Schema: [notification.ts](../apps/api/src/db/schema/notification.ts).

## Diagram

```mermaid
erDiagram
  User ||--o{ WorkspaceMembership : has
  Workspace ||--o{ WorkspaceMembership : has
  Workspace ||--o{ Team : has
  Workspace ||--o{ Project : has
  Project }o--o{ Team : "worked on by"
  User |o--o{ Project : leads
  Project |o--o{ Issue : has
  Team ||--o{ Status : has
  Team ||--o{ Issue : has
  Status |o--o{ Issue : has
  User ||--o{ Issue : creates
  User |o--o{ Issue : "assigned to"
  Issue ||--o{ Comment : has
  User ||--o{ Comment : writes
  Workspace |o--o{ Folder : has
  User |o--o{ Folder : "owns personally"
  Folder |o--o{ Folder : contains
  Folder |o--o{ Document : contains
  Workspace |o--o{ Document : has
  User |o--o{ Document : "owns personally"
  Workspace |o--o| TelegramChat : has
  Team |o--o| TelegramChat : has
  User ||--o{ Notification : gets
  Workspace |o--o{ Notification : has
  Team |o--o{ Notification : has
```

## Missing compared to Linear

- [ ] Comment threaded replies and reactions
- [x] File uploads in descriptions and comments
- [ ] Attachment: external link on an issue (PR, URL)
- [x] Project: workspace-level, many teams, lead; one project per issue
- [ ] Project status, dates, deletion
- [ ] Project milestone and project update
- [ ] Label: workspace or team, many per issue
- [ ] Team membership
- [ ] Team key and issue number (ENG-123)
- [ ] Status type (triage, backlog, unstarted, started, completed, canceled), color; issue always has a status
- [ ] Issue priority, estimate, due date
- [ ] Sub-issues
- [ ] Cycle
- [ ] Issue relation: blocks, related, duplicate
- [ ] Issue history
- [ ] Initiative
- [x] Document: in nested folders, workspace or personal
- [x] Notification: issue created, comment added; sent to the whole workspace
- [x] Telegram chat: one per workspace and per team
- [ ] Favorite
- [ ] Custom view
- [ ] Template
