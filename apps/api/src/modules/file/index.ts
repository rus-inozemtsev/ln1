import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { FileModel } from "@/modules/file/model";
import { FileService } from "@/modules/file/service";

export const fileController = new Elysia({
  prefix: "/workspace/:workspaceId/file",
})
  .use(authService)
  .post(
    "",
    ({ user, params, body }) =>
      FileService.upload(params.workspaceId, user.id, body.file),
    {
      auth: true,
      body: FileModel.uploadBody,
    }
  )
  .get(
    "/:fileId",
    ({ user, params }) =>
      FileService.get(params.workspaceId, params.fileId, user.id),
    { auth: true }
  )
  .delete(
    "/:fileId",
    async ({ user, params, status }) => {
      await FileService.remove(params.workspaceId, params.fileId, user.id);
      return status(204);
    },
    { auth: true }
  );
