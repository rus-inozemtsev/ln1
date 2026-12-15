export interface Workspace {
  id: string;
  title: string;
}

export interface TeamSummary {
  id: string;
  title: string;
}

export type WorkspaceWithTeams = Workspace & {
  description: string | null;
  teams: TeamSummary[];
};

export interface Team {
  description: string | null;
  id: string;
  title: string;
  workspaceId: string;
}

export interface IssueSummary {
  assigneeId: string | null;
  assigneeName: string | null;
  id: string;
  statusId: string | null;
  statusTitle: string | null;
  teamId: string;
  title: string;
}

export type WorkspaceIssue = IssueSummary & {
  teamTitle: string;
};

export type TeamWithIssues = Team & {
  statuses: Status[];
  issues: IssueSummary[];
};

export interface Issue {
  assigneeId: string | null;
  description: string | null;
  id: string;
  projectId: string | null;
  statusId: string | null;
  teamId: string;
  title: string;
}

export interface Status {
  id: string;
  title: string;
}

export interface Member {
  email: string;
  name: string;
  role: "owner" | "admin" | "member";
  userId: string;
}

/** A user the invite form may suggest. */
export interface UserHit {
  email: string;
  name: string;
  userId: string;
}

/** A workspace's pending invite, as its members see it. */
export interface PendingInvite {
  createdAt: string;
  email: string;
  expiresAt: string;
  id: string;
  invitedByName: string;
}

export interface Invite {
  createdAt: string;
  expiresAt: string;
  id: string;
  invitedByEmail: string;
  invitedByName: string;
  memberCount: number;
  workspaceDescription: string | null;
  workspaceId: string;
  workspaceTitle: string;
}

export interface Attachment {
  createdAt: string;
  id: string;
  name: string;
  size: number;
}

export interface Comment {
  body: string;
  createdAt: string;
  id: string;
  userId: string;
  userName: string;
}

export interface Project {
  id: string;
  leadId: string | null;
  leadName: string | null;
  teams: TeamSummary[];
  title: string;
}

export type ProjectWithIssues = Project & {
  issues: WorkspaceIssue[];
};

export interface FolderSummary {
  id: string;
  title: string;
}

/** A folder's contents; `path` runs from the top folder down to it, empty at the top level. */
export interface FolderContents {
  documents: { id: string; title: string; updatedAt: string }[];
  folders: FolderSummary[];
  path: FolderSummary[];
}

export interface Document {
  content: string | null;
  folderId: string | null;
  id: string;
  path: FolderSummary[];
  title: string;
}

/** Telegram chat of a workspace or a team; `canManage` is true for workspace owners and admins. */
export interface TelegramSettings {
  canManage: boolean;
  chat: { title: string } | null;
}

/** A notice for the signed-in user; `url` is an app path, unread while `readAt` is null. */
export interface Notification {
  createdAt: string;
  id: string;
  readAt: string | null;
  teamId: string | null;
  teamTitle: string | null;
  title: string;
  type: "issue_created" | "comment_created" | "invite_created";
  url: string | null;
  workspaceId: string | null;
  workspaceTitle: string | null;
}

/** Unread notifications of one workspace and team (null = none). */
export interface UnreadCount {
  count: number;
  teamId: string | null;
  workspaceId: string | null;
}
