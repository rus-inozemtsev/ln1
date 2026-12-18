import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { InviteModel } from "@/modules/invite/model";
import { InviteService } from "@/modules/invite/service";

/** The invitee's side of an invite; organization members create them under `/organization/:id/invite`. */
export const inviteController = new Elysia({ prefix: "/invite" })
  .use(authService)
  .get("", ({ user }) => InviteService.listMine(user.id), { auth: true })
  .get(
    "/:inviteId",
    ({ user, params, query }) =>
      InviteService.get(params.inviteId, user.id, query.token),
    { auth: true, query: InviteModel.tokenQuery }
  )
  .post(
    "/:inviteId/accept",
    ({ user, params, query }) =>
      InviteService.accept(params.inviteId, user.id, query.token),
    { auth: true, query: InviteModel.tokenQuery }
  )
  .post(
    "/:inviteId/decline",
    async ({ user, params, query, status }) => {
      await InviteService.decline(params.inviteId, user.id, query.token);
      return status(204);
    },
    { auth: true, query: InviteModel.tokenQuery }
  );
