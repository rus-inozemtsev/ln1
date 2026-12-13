import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { StatusModel } from "@/modules/status/model";
import { StatusService } from "@/modules/status/service";

export const statusController = new Elysia({
  prefix: "/workspace/:workspaceId/team/:teamId/status",
})
  .use(authService)
  .get(
    "",
    ({ user, params }) =>
      StatusService.list(params.workspaceId, params.teamId, user.id),
    {
      auth: true,
    }
  )
  .post(
    "",
    ({ user, params, body }) =>
      StatusService.create(
        params.workspaceId,
        params.teamId,
        user.id,
        body.title
      ),
    { auth: true, body: StatusModel.titleBody }
  )
  .put(
    "/order",
    async ({ user, params, body, status }) => {
      await StatusService.reorder(
        params.workspaceId,
        params.teamId,
        user.id,
        body.ids
      );
      return status(204);
    },
    { auth: true, body: StatusModel.orderBody }
  )
  .patch(
    "/:statusId",
    ({ user, params, body }) =>
      StatusService.rename(
        params.workspaceId,
        params.teamId,
        params.statusId,
        user.id,
        body.title
      ),
    { auth: true, body: StatusModel.titleBody }
  )
  .delete(
    "/:statusId",
    ({ user, params }) =>
      StatusService.remove(
        params.workspaceId,
        params.teamId,
        params.statusId,
        user.id
      ),
    { auth: true }
  );
