export type Workspace = {
  id: string;
  title: string;
};

export type TeamSummary = {
  id: string;
  title: string;
};

export type WorkspaceWithTeams = Workspace & {
  teams: TeamSummary[];
};

export type Team = {
  id: string;
  title: string;
  description: string | null;
  workspaceId: string;
};

export type IssueSummary = {
  id: string;
  title: string;
  statusId: string | null;
  statusTitle: string | null;
  teamId: string;
  assigneeId: string | null;
  assigneeName: string | null;
};

export type WorkspaceIssue = IssueSummary & {
  teamTitle: string;
};

export type TeamWithIssues = Team & {
  issues: IssueSummary[];
};

export type Issue = {
  id: string;
  title: string;
  description: string | null;
  statusId: string | null;
  assigneeId: string | null;
  projectId: string | null;
  teamId: string;
};

export type Status = {
  id: string;
  title: string;
};

export type Member = {
  userId: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "member";
};

export type Comment = {
  id: string;
  body: string;
  createdAt: string;
  userId: string;
  userName: string;
};

export type Project = {
  id: string;
  title: string;
  leadId: string | null;
  leadName: string | null;
  teams: TeamSummary[];
};

export type ProjectWithIssues = Project & {
  issues: WorkspaceIssue[];
};

export type FolderSummary = {
  id: string;
  title: string;
};

/** A folder's contents; `path` runs from the top folder down to it, empty at the top level. */
export type FolderContents = {
  path: FolderSummary[];
  folders: FolderSummary[];
  documents: { id: string; title: string; updatedAt: string }[];
};

export type Document = {
  id: string;
  title: string;
  content: string | null;
  folderId: string | null;
  path: FolderSummary[];
};

/** Telegram chat of a workspace or a team; `canManage` is true for workspace owners and admins. */
export type TelegramSettings = {
  chat: { title: string } | null;
  canManage: boolean;
};

/** A notice for the signed-in user; `url` is an app path, unread while `readAt` is null. */
export type Notification = {
  id: string;
  type: "issue_created" | "comment_created";
  title: string;
  url: string | null;
  readAt: string | null;
  createdAt: string;
  workspaceId: string | null;
  workspaceTitle: string | null;
  teamId: string | null;
  teamTitle: string | null;
};

/** Unread notifications of one workspace and team (null = none). */
export type UnreadCount = {
  workspaceId: string | null;
  teamId: string | null;
  count: number;
};
