import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { DriveModel } from "@/modules/drive/model";
import { DriveService } from "@/modules/drive/service";

/** Folders and documents of a space: "personal", "team-<teamId>" or an organization id. */
export const driveController = new Elysia({ prefix: "/drive/:space" })
  .use(authService)
  // Two routes, not `/folder/:folderId?`: Eden Treaty cannot type an optional path param.
  .get(
    "/folder",
    ({ user, params }) => DriveService.listFolder(params.space, null, user.id),
    { auth: true }
  )
  .get(
    "/folder/:folderId",
    ({ user, params }) =>
      DriveService.listFolder(params.space, params.folderId, user.id),
    { auth: true }
  )
  .post(
    "/folder",
    ({ user, params, body }) =>
      DriveService.createFolder(params.space, user.id, body),
    {
      auth: true,
      body: DriveModel.folderBody,
    }
  )
  .patch(
    "/folder/:folderId",
    ({ user, params, body }) =>
      DriveService.renameFolder(
        params.space,
        params.folderId,
        user.id,
        body.title
      ),
    { auth: true, body: DriveModel.renameBody }
  )
  .delete(
    "/folder/:folderId",
    async ({ user, params, status }) => {
      await DriveService.removeFolder(params.space, params.folderId, user.id);
      return status(204);
    },
    { auth: true }
  )
  .post(
    "/document",
    ({ user, params, body }) =>
      DriveService.createDocument(params.space, user.id, body),
    { auth: true, body: DriveModel.documentBody }
  )
  .get(
    "/document/:documentId",
    ({ user, params }) =>
      DriveService.getDocument(params.space, params.documentId, user.id),
    { auth: true }
  )
  .patch(
    "/document/:documentId",
    ({ user, params, body }) =>
      DriveService.updateDocument(
        params.space,
        params.documentId,
        user.id,
        body
      ),
    { auth: true, body: DriveModel.documentUpdateBody }
  )
  .delete(
    "/document/:documentId",
    async ({ user, params, status }) => {
      await DriveService.removeDocument(
        params.space,
        params.documentId,
        user.id
      );
      return status(204);
    },
    { auth: true }
  );
