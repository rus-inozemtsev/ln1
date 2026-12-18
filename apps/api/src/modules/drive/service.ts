import { and, asc, eq, isNull } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  document,
  folder,
  organization,
  organizationMembership,
  team,
} from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import type { DriveModel } from "@/modules/drive/model";
import { OrganizationService } from "@/modules/organization/service";

/** Owner of folders and documents: exactly one of the three is set. */
interface Space {
  organizationId: string | null;
  teamId: string | null;
  userId: string | null;
}

/**
 * Where folders and documents live: `space` is "personal" (the user's own, shown in every organization),
 * "team-<teamId>" (a team's, for its organization's members) or an organization id (its members').
 * 404 when the user may not open it.
 */
async function findSpace(space: string, userId: string): Promise<Space> {
  if (space === "personal") {
    return { organizationId: null, userId, teamId: null };
  }
  if (space.startsWith("team-")) {
    const teamId = space.slice("team-".length);
    const [found] = isUuid(teamId)
      ? await db
          .select({ id: team.id, organizationId: team.organizationId })
          .from(team)
          .innerJoin(organization, eq(team.organizationId, organization.id))
          .innerJoin(
            organizationMembership,
            OrganizationService.memberOf(userId)
          )
          .where(eq(team.id, teamId))
          .limit(1)
      : [];
    if (!found) {
      throw status(404, "Not Found");
    }
    return {
      organizationId: found.organizationId,
      userId: null,
      teamId: found.id,
    };
  }
  const found = await OrganizationService.find(space, userId);
  return { organizationId: found.id, userId: null, teamId: null };
}

function inSpace(table: typeof folder | typeof document, space: Space) {
  if (space.teamId) {
    return eq(table.teamId, space.teamId);
  }
  // An organization's own documents, not its teams'.
  if (space.organizationId) {
    return and(
      eq(table.organizationId, space.organizationId),
      isNull(table.teamId)
    );
  }
  if (!space.userId) {
    throw new Error("Space has no owner");
  }
  return eq(table.userId, space.userId);
}

/** Folders from the top down to `folderId` (for breadcrumbs); null when it is not a folder of the space. */
async function folderPath(space: Space, folderId: string | null) {
  const path: { id: string; title: string }[] = [];
  if (!folderId) {
    return path;
  }
  // shortcut: loads every folder of the space to walk up in memory; use a recursive CTE if spaces grow to thousands of folders.
  const rows = await db
    .select({ id: folder.id, title: folder.title, parentId: folder.parentId })
    .from(folder)
    .where(inSpace(folder, space));
  const byId = new Map(rows.map((row) => [row.id, row]));
  // No route moves a folder, so parents never form a cycle.
  for (let id: string | null = folderId; id; ) {
    const row = byId.get(id);
    if (!row) {
      return null;
    }
    path.unshift({ id: row.id, title: row.title });
    id = row.parentId;
  }
  return path;
}

/** 404 unless `folderId` is a folder of the space. */
async function requireFolder(space: Space, folderId: string) {
  if (!(await folderPath(space, folderId))) {
    throw status(404, "Not Found");
  }
}

/** 422 unless `folderId` is a folder of the space or null (the top). */
async function requireParent(space: Space, folderId: string | null) {
  if (!(await folderPath(space, folderId))) {
    throw status(422, "Unknown folder");
  }
}

async function findDocument(space: Space, documentId: string) {
  const [row] = isUuid(documentId)
    ? await db
        .select({
          id: document.id,
          title: document.title,
          content: document.content,
          folderId: document.folderId,
        })
        .from(document)
        .where(and(eq(document.id, documentId), inSpace(document, space)))
        .limit(1)
    : [];
  if (!row) {
    throw status(404, "Not Found");
  }
  const path = await folderPath(space, row.folderId);
  if (!path) {
    throw status(404, "Not Found");
  }
  return { ...row, path };
}

export abstract class DriveService {
  /** The folder's path, subfolders and documents; no `folderId` means the top of the space. */
  static async listFolder(
    spaceId: string,
    folderId: string | null,
    userId: string
  ) {
    const space = await findSpace(spaceId, userId);
    const path = await folderPath(space, folderId);
    if (!path) {
      throw status(404, "Not Found");
    }
    const folders = await db
      .select({ id: folder.id, title: folder.title })
      .from(folder)
      .where(
        and(
          inSpace(folder, space),
          folderId ? eq(folder.parentId, folderId) : isNull(folder.parentId)
        )
      )
      .orderBy(asc(folder.title), asc(folder.id));
    const documents = await db
      .select({
        id: document.id,
        title: document.title,
        updatedAt: document.updatedAt,
      })
      .from(document)
      .where(
        and(
          inSpace(document, space),
          folderId ? eq(document.folderId, folderId) : isNull(document.folderId)
        )
      )
      .orderBy(asc(document.title), asc(document.id));
    return { path, folders, documents };
  }

  static async createFolder(
    spaceId: string,
    userId: string,
    body: DriveModel["folderBody"]
  ) {
    const space = await findSpace(spaceId, userId);
    const title = requireTitle(body.title);
    const parentId = body.parentId ?? null;
    await requireParent(space, parentId);
    return one(
      await db
        .insert(folder)
        .values({ title, parentId, ...space })
        .returning({ id: folder.id, title: folder.title })
    );
  }

  static async renameFolder(
    spaceId: string,
    folderId: string,
    userId: string,
    rawTitle: string
  ) {
    await requireFolder(await findSpace(spaceId, userId), folderId);
    const title = requireTitle(rawTitle);
    return one(
      await db
        .update(folder)
        .set({ title })
        .where(eq(folder.id, folderId))
        .returning({ id: folder.id, title: folder.title })
    );
  }

  static async removeFolder(spaceId: string, folderId: string, userId: string) {
    await requireFolder(await findSpace(spaceId, userId), folderId);
    // Subfolders and documents go with it (ON DELETE CASCADE).
    // shortcut: files uploaded into deleted documents stay in storage; delete their links' files if storage grows.
    await db.delete(folder).where(eq(folder.id, folderId));
  }

  static async createDocument(
    spaceId: string,
    userId: string,
    body: DriveModel["documentBody"]
  ) {
    const space = await findSpace(spaceId, userId);
    const title = requireTitle(body.title);
    const folderId = body.folderId ?? null;
    await requireParent(space, folderId);
    const created = one(
      await db
        .insert(document)
        .values({ title, folderId, ...space })
        .returning({ id: document.id })
    );
    return findDocument(space, created.id);
  }

  static async getDocument(
    spaceId: string,
    documentId: string,
    userId: string
  ) {
    return findDocument(await findSpace(spaceId, userId), documentId);
  }

  /** Only the fields in the body change (undefined = keep). */
  static async updateDocument(
    spaceId: string,
    documentId: string,
    userId: string,
    body: DriveModel["documentUpdateBody"]
  ) {
    const space = await findSpace(spaceId, userId);
    const found = await findDocument(space, documentId);
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    let content: string | null | undefined;
    if (body.content !== undefined) {
      content = body.content.trim() ? body.content : null;
    }
    await db
      .update(document)
      .set({ title, content, updatedAt: new Date() })
      .where(eq(document.id, found.id));
    return findDocument(space, found.id);
  }

  static async removeDocument(
    spaceId: string,
    documentId: string,
    userId: string
  ) {
    const found = await findDocument(
      await findSpace(spaceId, userId),
      documentId
    );
    await db.delete(document).where(eq(document.id, found.id));
  }
}
