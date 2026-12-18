import { and, eq } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import { annotation } from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { OrganizationService } from "@/modules/organization/service";

// shortcut: rows stay when their image leaves the document; delete them in FileService.removeUnlinked if they pile up.
export abstract class AnnotationService {
  static async create(
    organizationId: string,
    userId: string,
    fileId: string,
    data: unknown
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    if (!isUuid(fileId)) {
      throw status(422, "fileId must be an upload's id");
    }
    return one(
      await db
        .insert(annotation)
        .values({ organizationId: found.id, fileId, data })
        .returning({ id: annotation.id })
    );
  }

  static async get(organizationId: string, id: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    const [row] = isUuid(id)
      ? await db
          .select({
            id: annotation.id,
            fileId: annotation.fileId,
            data: annotation.data,
          })
          .from(annotation)
          .where(
            and(eq(annotation.id, id), eq(annotation.organizationId, found.id))
          )
          .limit(1)
      : [];
    if (!row) {
      throw status(404, "Not Found");
    }
    return row;
  }

  static async update(
    organizationId: string,
    id: string,
    userId: string,
    data: unknown
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const rows = isUuid(id)
      ? await db
          .update(annotation)
          .set({ data })
          .where(
            and(eq(annotation.id, id), eq(annotation.organizationId, found.id))
          )
          .returning({ id: annotation.id })
      : [];
    if (rows.length === 0) {
      throw status(404, "Not Found");
    }
  }
}
