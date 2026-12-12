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
