import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { InviteModel } from "@/modules/invite/model";
import { InviteService } from "@/modules/invite/service";
import { WorkspaceModel } from "@/modules/workspace/model";
import { WorkspaceService } from "@/modules/workspace/service";

/** Only workspace members may access a workspace and what is in it; anyone else gets 404. */
export const workspaceController = new Elysia({ prefix: "/workspace" })
  .use(authService)
  .get("", ({ user }) => WorkspaceService.list(user.id), { auth: true })
  .post("", ({ user, body }) => WorkspaceService.create(user.id, body.title), {
    auth: true,
    body: WorkspaceModel.titleBody,
  })
  .get(
    "/:workspaceId",
    ({ user, params }) => WorkspaceService.get(params.workspaceId, user.id),
    {
      auth: true,
    }
  )
  .patch(
    "/:workspaceId",
    ({ user, params, body }) =>
      WorkspaceService.update(params.workspaceId, user.id, body),
    { auth: true, body: WorkspaceModel.updateBody }
  )
  .delete(
    "/:workspaceId",
    async ({ user, params, status }) => {
      await WorkspaceService.remove(params.workspaceId, user.id);
      return status(204);
    },
    { auth: true }
  )
  .get(
    "/:workspaceId/membership",
    ({ user, params }) =>
      WorkspaceService.listMembers(params.workspaceId, user.id),
    { auth: true }
  )
  .delete(
    "/:workspaceId/membership/:memberId",
    async ({ user, params, status }) => {
      await WorkspaceService.removeMember(
        params.workspaceId,
        user.id,
        params.memberId
      );
      return status(204);
    },
    { auth: true }
  )
  .post(
    "/:workspaceId/invite",
    ({ user, params, body }) =>
      InviteService.create(params.workspaceId, user.id, body.email),
    { auth: true, body: InviteModel.createBody }
  )
  .get(
    "/:workspaceId/invite",
    ({ user, params }) =>
      InviteService.listForWorkspace(params.workspaceId, user.id),
    { auth: true }
  )
  .delete(
    "/:workspaceId/invite/:inviteId",
    async ({ user, params, status }) => {
      await InviteService.revoke(params.workspaceId, user.id, params.inviteId);
      return status(204);
    },
    { auth: true }
  )
  .post(
    "/:workspaceId/invite/:inviteId/resend",
    async ({ user, params, status }) => {
      await InviteService.resend(params.workspaceId, user.id, params.inviteId);
      return status(204);
    },
    { auth: true }
  )
  .get(
    "/:workspaceId/user",
    ({ user, params, query }) =>
      WorkspaceService.searchUsers(params.workspaceId, user.id, query.query),
    { auth: true, query: WorkspaceModel.userQuery }
  )
  .get(
    "/:workspaceId/issue",
    ({ user, params }) =>
      WorkspaceService.listIssues(params.workspaceId, user.id),
    { auth: true }
  );
