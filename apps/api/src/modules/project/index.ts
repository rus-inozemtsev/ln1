import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { ProjectModel } from "@/modules/project/model";
import { ProjectService } from "@/modules/project/service";

export const projectController = new Elysia({
  prefix: "/organization/:organizationId/project",
})
  .use(authService)
  .get(
    "",
    ({ user, params }) => ProjectService.list(params.organizationId, user.id),
    { auth: true }
  )
  .post(
    "",
    ({ user, params, body }) =>
      ProjectService.create(params.organizationId, user.id, body),
    {
      auth: true,
      body: ProjectModel.createBody,
    }
  )
  .get(
    "/:projectId",
    ({ user, params }) =>
      ProjectService.get(params.organizationId, params.projectId, user.id),
    { auth: true }
  )
  .patch(
    "/:projectId",
    ({ user, params, body }) =>
      ProjectService.update(
        params.organizationId,
        params.projectId,
        user.id,
        body
      ),
    { auth: true, body: ProjectModel.updateBody }
  );
