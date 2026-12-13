import { and, asc, eq, inArray, notInArray } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  issue,
  project,
  projectTeam,
  status as statusTable,
  team,
  user as userTable,
} from "@/db/tables";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import type { ProjectModel } from "@/modules/project/model";
import { WorkspaceService } from "@/modules/workspace/service";

/** Projects of the workspace (all, or the one `projectId`) with their lead and teams. */
async function loadProjects(workspaceId: string, projectId?: string) {
  const projects = await db
    .select({
      id: project.id,
      title: project.title,
      leadId: project.leadId,
      leadName: userTable.name,
    })
    .from(project)
    .leftJoin(userTable, eq(project.leadId, userTable.id))
    .where(
      and(
        eq(project.workspaceId, workspaceId),
        projectId ? eq(project.id, projectId) : undefined
      )
    )
    .orderBy(asc(project.createdAt), asc(project.id));
  const links = projects.length
    ? await db
        .select({
          projectId: projectTeam.projectId,
          id: team.id,
          title: team.title,
        })
        .from(projectTeam)
        .innerJoin(team, eq(projectTeam.teamId, team.id))
        .where(
          inArray(
            projectTeam.projectId,
            projects.map((p) => p.id)
          )
        )
        .orderBy(asc(team.createdAt))
    : [];
  return projects.map((p) => ({
    ...p,
    teams: links
      .filter((l) => l.projectId === p.id)
      .map(({ id, title }) => ({ id, title })),
  }));
}

async function findProject(workspaceId: string, projectId: string) {
  const [row] = await loadProjects(workspaceId, projectId);
  if (!row) {
    throw status(404, "Not Found");
  }
  return row;
}

/** 422 unless every id in `teamIds` (no repeats) is a team of the workspace. */
async function requireWorkspaceTeams(workspaceId: string, teamIds: string[]) {
  const rows =
    new Set(teamIds).size === teamIds.length
      ? await db
          .select({ id: team.id })
          .from(team)
          .where(
            and(eq(team.workspaceId, workspaceId), inArray(team.id, teamIds))
          )
      : [];
  if (rows.length !== teamIds.length) {
    throw status(422, "Unknown team");
  }
}

async function requireLead(workspaceId: string, leadId: string) {
  if (!(await WorkspaceService.isMember(workspaceId, leadId))) {
    throw status(422, "Lead is not a workspace member");
  }
}

export abstract class ProjectService {
  /** Whether the project includes the team, so the team's issues may belong to it. */
  static async hasTeam(projectId: string, teamId: string) {
    const [row] = await db
      .select({ projectId: projectTeam.projectId })
      .from(projectTeam)
      .where(
        and(
          eq(projectTeam.projectId, projectId),
          eq(projectTeam.teamId, teamId)
        )
      )
      .limit(1);
    return Boolean(row);
  }

  static async list(workspaceId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    return loadProjects(found.id);
  }

  static async create(
    workspaceId: string,
    userId: string,
    body: ProjectModel["createBody"]
  ) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const title = requireTitle(body.title);
    await requireWorkspaceTeams(found.id, body.teamIds);
    // Led by the creator unless the body says otherwise (null = no lead).
    const leadId = body.leadId === undefined ? userId : body.leadId;
    if (leadId !== null) {
      await requireLead(found.id, leadId);
    }
    const id = await db.transaction(async (tx) => {
      const created = one(
        await tx
          .insert(project)
          .values({ title, leadId, workspaceId: found.id })
          .returning({ id: project.id })
      );
      await tx
        .insert(projectTeam)
        .values(
          body.teamIds.map((teamId) => ({ projectId: created.id, teamId }))
        );
      return created.id;
    });
    return findProject(found.id, id);
  }

  /** The project with its issues. */
  static async get(workspaceId: string, projectId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const row = await findProject(found.id, projectId);
    const issues = await db
      .select({
        id: issue.id,
        title: issue.title,
        statusId: issue.statusId,
        statusTitle: statusTable.title,
        teamId: team.id,
        teamTitle: team.title,
        assigneeId: issue.assigneeId,
        assigneeName: userTable.name,
      })
      .from(issue)
      .innerJoin(team, eq(issue.teamId, team.id))
      .leftJoin(statusTable, eq(issue.statusId, statusTable.id))
      .leftJoin(userTable, eq(issue.assigneeId, userTable.id))
      .where(eq(issue.projectId, row.id))
      .orderBy(asc(issue.createdAt), asc(issue.id));
    return { ...row, issues };
  }

  /** Only the fields in the body change (undefined = keep); a null leadId clears the lead. */
  static async update(
    workspaceId: string,
    projectId: string,
    userId: string,
    body: ProjectModel["updateBody"]
  ) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const row = await findProject(found.id, projectId);
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    const { teamIds, leadId } = body;
    if (teamIds) {
      await requireWorkspaceTeams(found.id, teamIds);
    }
    if (leadId !== null && leadId !== undefined) {
      await requireLead(found.id, leadId);
    }
    await db.transaction(async (tx) => {
      await tx
        .update(project)
        .set({ title, leadId, updatedAt: new Date() })
        .where(eq(project.id, row.id));
      if (!teamIds) {
        return;
      }
      await tx.delete(projectTeam).where(eq(projectTeam.projectId, row.id));
      await tx
        .insert(projectTeam)
        .values(teamIds.map((teamId) => ({ projectId: row.id, teamId })));
      // Issues of teams no longer in the project leave it.
      await tx
        .update(issue)
        .set({ projectId: null })
        .where(
          and(eq(issue.projectId, row.id), notInArray(issue.teamId, teamIds))
        );
    });
    return findProject(found.id, row.id);
  }
}
