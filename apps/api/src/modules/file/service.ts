import { s3 } from "bun";
import { like } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import { comment, document, issue } from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { WorkspaceService } from "@/modules/workspace/service";

/** File ids of this workspace's uploads linked from `markdown`. */
function linkedFileIds(workspaceId: string, markdown: string | null) {
  const re = new RegExp(
    `/api/workspace/${workspaceId}/file/[0-9a-f-]{36}`,
    "giu"
  );
  // The id is the match's last 36 characters.
  return new Set(
    Array.from(markdown?.matchAll(re) ?? [], (m) => m[0].slice(-36))
  );
}

/** How long an unlinked upload waits before deletion, so undo or cut-and-paste can bring its link back. */
const UNLINKED_GRACE_MS = 60 * 60 * 1000;

/** Uploads are stored in RustFS (Bun's `s3` reads the `S3_*` env) as `<workspaceId>/<fileId>`. */
export abstract class FileService {
  static async upload(workspaceId: string, userId: string, file: File) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const fileId = Bun.randomUUIDv7();
    const what = `${found.id}/${fileId} "${file.name}" ${file.size}B ${file.type || "-"}`;
    const t = performance.now();
    console.log(`s3 write start ${what}`);
    await s3
      .write(`${found.id}/${fileId}`, file, {
        type: file.type || "application/octet-stream",
        // Images render inline; anything else downloads under its original name.
        contentDisposition: file.type.startsWith("image/")
          ? "inline"
          : `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      })
      .catch((err: unknown) => {
        console.error(`s3 write failed ${what}`, err);
        throw err;
      });
    console.log(`s3 write done ${what} ${Math.round(performance.now() - t)}ms`);
    return { id: fileId, url: `/api/workspace/${found.id}/file/${fileId}` };
  }

  static async get(workspaceId: string, fileId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    if (!isUuid(fileId)) {
      throw status(404, "Not Found");
    }
    const res = await fetch(s3.presign(`${found.id}/${fileId}`));
    if (!res.ok) {
      throw status(404, "Not Found");
    }
    return new Response(res.body, {
      headers: {
        "content-type":
          res.headers.get("content-type") ?? "application/octet-stream",
        "content-disposition":
          res.headers.get("content-disposition") ?? "attachment",
        // File ids are never reused, so the bytes never change.
        "cache-control": "private, max-age=31536000, immutable",
        // Uploads are user content on the app origin: never let one (e.g. an SVG) run script.
        "content-security-policy":
          "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        "x-content-type-options": "nosniff",
      },
    });
  }

  static async remove(workspaceId: string, fileId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    if (!isUuid(fileId)) {
      throw status(404, "Not Found");
    }
    await s3.delete(`${found.id}/${fileId}`);
  }

  /** Schedules deletion of the uploads `before` linked and `after` no longer does. */
  static removeUnlinked(
    workspaceId: string,
    before: string | null,
    after: string | null
  ) {
    const kept = linkedFileIds(workspaceId, after);
    for (const id of linkedFileIds(workspaceId, before)) {
      if (!kept.has(id)) {
        // shortcut: pending deletions live in memory, so a restart keeps the file forever; persist them if storage grows.
        setTimeout(() => {
          FileService.deleteIfUnlinked(workspaceId, id).catch((err: unknown) =>
            console.error(
              `unlinked file delete failed ${workspaceId}/${id}`,
              err
            )
          );
        }, UNLINKED_GRACE_MS).unref();
      }
    }
  }

  /** Deletes the upload unless an issue, comment or document links it; true if deleted. */
  static async deleteIfUnlinked(workspaceId: string, fileId: string) {
    const link = `%/api/workspace/${workspaceId}/file/${fileId}%`;
    const found = await Promise.all([
      db
        .select({ id: issue.id })
        .from(issue)
        .where(like(issue.description, link))
        .limit(1),
      db
        .select({ id: comment.id })
        .from(comment)
        .where(like(comment.body, link))
        .limit(1),
      db
        .select({ id: document.id })
        .from(document)
        .where(like(document.content, link))
        .limit(1),
    ]);
    if (found.some((rows) => rows.length > 0)) {
      return false;
    }
    await s3.delete(`${workspaceId}/${fileId}`);
    return true;
  }
}
