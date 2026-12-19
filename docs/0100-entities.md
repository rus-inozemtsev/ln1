# Entities

Schema: [apps/api/src/db/schema/](../apps/api/src/db/schema/).

## Organization

An organization is a company. It has members and teams.

## Team

A team is a group inside an organization that works on one area, for example Engineering or Design. It has its own statuses and tasks.

## Project

A project is a larger piece of work in an organization, for example a launch. It has a title, an optional lead and one or more teams working on it. The lead is an organization member; a new project is led by its creator unless another member or nobody is picked.

## Status

A status is a column of the team's board, for example Todo or Done. The team orders its statuses; the board shows its columns in that order. Each status has a color picked from 64 presets; the board and the status list show it as a dot.

## Task

A task is a piece of work in a team. It has a title, a Markdown description, an optional status, an optional assignee and an optional project.

- The assignee is a member of the organization. A new task is assigned to its creator unless another member or nobody is picked.
- The project must include the task's team. Removing a team from a project takes that team's tasks out of it.
- Tasks have an order within their team, shared by the team's list and board. A new task goes last.
- A personal task is in no team:
  - Only its creator sees it, in their personal section, and it is always assigned to them.
  - Its organization is picked under it, then optionally a team of that organization.
  - Picking a team moves the task into it, out of the personal list.
  - Deleting its organization keeps the task and clears the pick.
- Files pasted or dropped into a description or a comment are stored in RustFS (S3-compatible storage); the Markdown keeps only a link. Only organization members can open the file. A file whose link is removed from a description is deleted.

## Attachment

An attachment is a file attached to a task, listed under its description. It is stored in RustFS like the files in a description; only organization members can open it. Removing an attachment deletes the file.

- Files are attached from a modal: picked, or dragged onto the task page. Images dropped into a description or a comment stay inline there; any other dropped file opens the modal.
- Each file is at most 95 MB.

## Comment

A comment is a Markdown message on a task by a user, listed oldest first.

## Folder

A folder holds documents and other folders, nested to any depth. It belongs either to an organization, for its members, or personally to one user, who sees it in every organization. A subfolder belongs to the same owner as its parent. Deleting a folder deletes its subfolders and documents.

## Document

A document is a Markdown page with a title, in a folder or at the top level. Like a folder, it belongs either to an organization or personally to one user, the same as its folder.

## Telegram chat

A Telegram chat is a group in Telegram where the ln1 bot works for an organization or for one of its teams. An organization has at most one chat, and so does each team. A chat belongs to one organization or one team, never to two. Only organization owners and admins link and unlink chats. When a task is created in a team, a link to it is posted to the team's chat.

## Notification

A notification tells one user that something happened. It may belong to an organization or to one of its teams, and links to what happened. It is unread until the user opens a list that shows it. When a task is created or commented on, every member of the organization, the author included, gets a notification. Schema: [notification.ts](../apps/api/src/db/schema/notification.ts).

## Diagram

```mermaid
erDiagram
  User ||--o{ OrganizationMembership : has
  Organization ||--o{ OrganizationMembership : has
  Organization ||--o{ Team : has
  Organization ||--o{ Project : has
  Project }o--o{ Team : "worked on by"
  User |o--o{ Project : leads
  Project |o--o{ Task : has
  Team ||--o{ Status : has
  Team ||--o{ Task : has
  Status |o--o{ Task : has
  User ||--o{ Task : creates
  User |o--o{ Task : "assigned to"
  Task ||--o{ Comment : has
  Task ||--o{ Attachment : has
  User ||--o{ Attachment : uploads
  User ||--o{ Comment : writes
  Organization |o--o{ Folder : has
  User |o--o{ Folder : "owns personally"
  Folder |o--o{ Folder : contains
  Folder |o--o{ Document : contains
  Organization |o--o{ Document : has
  User |o--o{ Document : "owns personally"
  Organization |o--o| TelegramChat : has
  Team |o--o| TelegramChat : has
  User ||--o{ Notification : gets
  Organization |o--o{ Notification : has
  Team |o--o{ Notification : has
```
