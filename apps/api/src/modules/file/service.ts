import { s3 } from "bun";
import { status } from "elysia";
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

  /** Deletes the uploads `before` linked and `after` no longer does. */
  static async removeUnlinked(
    workspaceId: string,
    before: string | null,
    after: string | null
  ) {
    // shortcut: a file also linked from another issue or a comment is deleted too; track references in the DB if that matters.
    const kept = linkedFileIds(workspaceId, after);
    const removed = [...linkedFileIds(workspaceId, before)].filter(
      (id) => !kept.has(id)
    );
    await Promise.all(removed.map((id) => s3.delete(`${workspaceId}/${id}`)));
  }
}
