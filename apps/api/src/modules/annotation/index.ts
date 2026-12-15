import { Elysia } from "elysia";
import { AnnotationModel } from "@/modules/annotation/model";
import { AnnotationService } from "@/modules/annotation/service";
import { authService } from "@/modules/auth";

export const annotationController = new Elysia({
  prefix: "/workspace/:workspaceId/annotation",
})
  .use(authService)
  .post(
    "",
    ({ user, params, body }) =>
      AnnotationService.create(
        params.workspaceId,
        user.id,
        body.fileId,
        body.data
      ),
    { auth: true, body: AnnotationModel.createBody }
  )
  .get(
    "/:id",
    ({ user, params }) =>
      AnnotationService.get(params.workspaceId, params.id, user.id),
    { auth: true }
  )
  .put(
    "/:id",
    async ({ user, params, body, status }) => {
      await AnnotationService.update(
        params.workspaceId,
        params.id,
        user.id,
        body.data
      );
      return status(204);
    },
    { auth: true, body: AnnotationModel.updateBody }
  );
