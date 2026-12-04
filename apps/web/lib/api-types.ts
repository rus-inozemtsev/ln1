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
  status: string;
};

export type TeamWithIssues = Team & {
  issues: IssueSummary[];
};

export type Issue = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  teamId: string;
};
