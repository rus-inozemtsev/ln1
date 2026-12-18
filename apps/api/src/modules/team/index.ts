import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { TeamModel } from "@/modules/team/model";
import { TeamService } from "@/modules/team/service";

export const teamController = new Elysia({
  prefix: "/organization/:organizationId/team",
})
  .use(authService)
  .post(
    "",
    ({ user, params, body }) =>
      TeamService.create(params.organizationId, user.id, body.title),
    {
      auth: true,
      body: TeamModel.createBody,
    }
  )
  .get(
    "/:teamId",
    ({ user, params }) =>
      TeamService.get(params.organizationId, params.teamId, user.id),
    { auth: true }
  )
  .patch(
    "/:teamId",
    ({ user, params, body }) =>
      TeamService.update(params.organizationId, params.teamId, user.id, body),
    { auth: true, body: TeamModel.updateBody }
  )
  .delete(
    "/:teamId",
    async ({ user, params, status }) => {
      await TeamService.remove(params.organizationId, params.teamId, user.id);
      return status(204);
    },
    { auth: true }
  );
