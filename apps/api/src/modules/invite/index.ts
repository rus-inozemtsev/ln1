import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { InviteService } from "@/modules/invite/service";

/** The invitee's side of an invite; workspace members create them under `/workspace/:id/invite`. */
export const inviteController = new Elysia({ prefix: "/invite" })
  .use(authService)
  .get("", ({ user }) => InviteService.listMine(user.id), { auth: true })
  .get(
    "/:inviteId",
    ({ user, params }) => InviteService.get(params.inviteId, user.id),
    {
      auth: true,
    }
  )
  .post(
    "/:inviteId/accept",
    ({ user, params }) => InviteService.accept(params.inviteId, user.id),
    { auth: true }
  )
  .post(
    "/:inviteId/decline",
    async ({ user, params, status }) => {
      await InviteService.decline(params.inviteId, user.id);
      return status(204);
    },
    { auth: true }
  );
