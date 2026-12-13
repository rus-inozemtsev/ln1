import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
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
      WorkspaceService.update(params.workspaceId, user.id, body.title),
    { auth: true, body: WorkspaceModel.titleBody }
  )
  .get(
    "/:workspaceId/membership",
    ({ user, params }) =>
      WorkspaceService.listMembers(params.workspaceId, user.id),
    { auth: true }
  )
  .post(
    "/:workspaceId/membership",
    ({ user, params, body }) =>
      WorkspaceService.addMember(params.workspaceId, user.id, body.email),
    { auth: true, body: WorkspaceModel.memberBody }
  )
  .get(
    "/:workspaceId/issue",
    ({ user, params }) =>
      WorkspaceService.listIssues(params.workspaceId, user.id),
    { auth: true }
  );
