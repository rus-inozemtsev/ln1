import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { ProjectModel } from "@/modules/project/model";
import { ProjectService } from "@/modules/project/service";

export const projectController = new Elysia({
  prefix: "/workspace/:workspaceId/project",
})
  .use(authService)
  .get(
    "",
    ({ user, params }) => ProjectService.list(params.workspaceId, user.id),
    { auth: true }
  )
  .post(
    "",
    ({ user, params, body }) =>
      ProjectService.create(params.workspaceId, user.id, body),
    {
      auth: true,
      body: ProjectModel.createBody,
    }
  )
  .get(
    "/:projectId",
    ({ user, params }) =>
      ProjectService.get(params.workspaceId, params.projectId, user.id),
    { auth: true }
  )
  .patch(
    "/:projectId",
    ({ user, params, body }) =>
      ProjectService.update(
        params.workspaceId,
        params.projectId,
        user.id,
        body
      ),
    { auth: true, body: ProjectModel.updateBody }
  );
