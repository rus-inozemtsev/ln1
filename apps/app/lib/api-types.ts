export interface Organization {
  id: string;
  title: string;
}

export interface TeamSummary {
  id: string;
  title: string;
}

export type OrganizationWithTeams = Organization & {
  description: string | null;
  teams: TeamSummary[];
};

export interface Team {
  description: string | null;
  id: string;
  organizationId: string;
  title: string;
}

export interface TaskSummary {
  assigneeId: string | null;
  assigneeName: string | null;
  id: string;
  statusColor: string | null;
  statusId: string | null;
  statusTitle: string | null;
  teamId: string;
  title: string;
}

export type OrganizationTask = TaskSummary & {
  teamTitle: string;
};

export type TeamWithTasks = Team & {
  statuses: Status[];
  tasks: TaskSummary[];
};

export interface Task {
  assigneeId: string | null;
  description: string | null;
  id: string;
  projectId: string | null;
  statusId: string | null;
  teamId: string;
  title: string;
}

export interface Status {
  /** A preset from `statusColors`. */
  color: string;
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

/** An organization's pending invite, as its members see it. */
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
  organizationDescription: string | null;
  organizationId: string;
  organizationTitle: string;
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

export type ProjectWithTasks = Project & {
  tasks: OrganizationTask[];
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

/** Telegram chat of an organization or a team; `canManage` is true for organization owners and admins. */
export interface TelegramSettings {
  canManage: boolean;
  chat: { title: string } | null;
}

/** A notice for the signed-in user; `url` is an app path, unread while `readAt` is null. */
export interface Notification {
  createdAt: string;
  id: string;
  organizationId: string | null;
  organizationTitle: string | null;
  readAt: string | null;
  teamId: string | null;
  teamTitle: string | null;
  title: string;
  type: "task_created" | "comment_created" | "invite_created";
  url: string | null;
}

/** Unread notifications of one organization and team (null = none). */
export interface UnreadCount {
  count: number;
  organizationId: string | null;
  teamId: string | null;
}

/** A task outside any team, only its creator's; organizationId is set once picked. */
export interface PersonalTask extends Omit<Task, "teamId"> {
  assigneeName: string | null;
  organizationId: string | null;
  organizationTitle: string | null;
  teamId: string | null;
}
