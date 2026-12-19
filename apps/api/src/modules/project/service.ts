import { and, asc, eq, inArray, notInArray } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  project,
  projectTeam,
  status as statusTable,
  task,
  team,
  user as userTable,
} from "@/db/tables";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import { OrganizationService } from "@/modules/organization/service";
import type { ProjectModel } from "@/modules/project/model";

/** Projects of the organization (all, or the one `projectId`) with their lead and teams. */
async function loadProjects(organizationId: string, projectId?: string) {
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
        eq(project.organizationId, organizationId),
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

async function findProject(organizationId: string, projectId: string) {
  const [row] = await loadProjects(organizationId, projectId);
  if (!row) {
    throw status(404, "Not Found");
  }
  return row;
}

/** 422 unless every id in `teamIds` (no repeats) is a team of the organization. */
async function requireOrganizationTeams(
  organizationId: string,
  teamIds: string[]
) {
  const rows =
    new Set(teamIds).size === teamIds.length
      ? await db
          .select({ id: team.id })
          .from(team)
          .where(
            and(
              eq(team.organizationId, organizationId),
              inArray(team.id, teamIds)
            )
          )
      : [];
  if (rows.length !== teamIds.length) {
    throw status(422, "Unknown team");
  }
}

async function requireLead(organizationId: string, leadId: string) {
  if (!(await OrganizationService.isMember(organizationId, leadId))) {
    throw status(422, "Lead is not an organization member");
  }
}

export abstract class ProjectService {
  /** Whether the project includes the team, so the team's tasks may belong to it. */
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

  static async list(organizationId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    return loadProjects(found.id);
  }

  static async create(
    organizationId: string,
    userId: string,
    body: ProjectModel["createBody"]
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const title = requireTitle(body.title);
    await requireOrganizationTeams(found.id, body.teamIds);
    // Led by the creator unless the body says otherwise (null = no lead).
    const leadId = body.leadId === undefined ? userId : body.leadId;
    if (leadId !== null) {
      await requireLead(found.id, leadId);
    }
    const id = await db.transaction(async (tx) => {
      const created = one(
        await tx
          .insert(project)
          .values({ title, leadId, organizationId: found.id })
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

  /** The project with its tasks. */
  static async get(organizationId: string, projectId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    const row = await findProject(found.id, projectId);
    const tasks = await db
      .select({
        id: task.id,
        title: task.title,
        statusId: task.statusId,
        statusTitle: statusTable.title,
        statusColor: statusTable.color,
        teamId: team.id,
        teamTitle: team.title,
        assigneeId: task.assigneeId,
        assigneeName: userTable.name,
      })
      .from(task)
      .innerJoin(team, eq(task.teamId, team.id))
      .leftJoin(statusTable, eq(task.statusId, statusTable.id))
      .leftJoin(userTable, eq(task.assigneeId, userTable.id))
      .where(eq(task.projectId, row.id))
      .orderBy(asc(task.createdAt), asc(task.id));
    return { ...row, tasks };
  }

  /** Only the fields in the body change (undefined = keep); a null leadId clears the lead. */
  static async update(
    organizationId: string,
    projectId: string,
    userId: string,
    body: ProjectModel["updateBody"]
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const row = await findProject(found.id, projectId);
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    const { teamIds, leadId } = body;
    if (teamIds) {
      await requireOrganizationTeams(found.id, teamIds);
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
      // Tasks of teams no longer in the project leave it.
      await tx
        .update(task)
        .set({ projectId: null })
        .where(
          and(eq(task.projectId, row.id), notInArray(task.teamId, teamIds))
        );
    });
    return findProject(found.id, row.id);
  }
}
