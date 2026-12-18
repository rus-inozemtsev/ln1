import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { FileModel } from "@/modules/file/model";
import { FileService } from "@/modules/file/service";

export const fileController = new Elysia({
  prefix: "/organization/:organizationId/file",
})
  .use(authService)
  .post(
    "",
    ({ user, params, body }) =>
      FileService.upload(params.organizationId, user.id, body.file),
    {
      auth: true,
      body: FileModel.uploadBody,
    }
  )
  // Temporary: the attach modal's upload diagnostics, to read in the server log.
  .post(
    "/log",
    ({ user, body, status }) => {
      console.log(`client ${user.id}`, JSON.stringify(body));
      return status(204);
    },
    { auth: true, body: FileModel.logBody }
  )
  .get(
    "/:fileId",
    ({ user, params }) =>
      FileService.get(params.organizationId, params.fileId, user.id),
    { auth: true }
  )
  .delete(
    "/:fileId",
    async ({ user, params, status }) => {
      await FileService.remove(params.organizationId, params.fileId, user.id);
      return status(204);
    },
    { auth: true }
  );
