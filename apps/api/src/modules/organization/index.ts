import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { InviteModel } from "@/modules/invite/model";
import { InviteService } from "@/modules/invite/service";
import { OrganizationModel } from "@/modules/organization/model";
import { OrganizationService } from "@/modules/organization/service";

/** Only organization members may access an organization and what is in it; anyone else gets 404. */
export const organizationController = new Elysia({ prefix: "/organization" })
  .use(authService)
  .get("", ({ user }) => OrganizationService.list(user.id), { auth: true })
  .post(
    "",
    ({ user, body }) => OrganizationService.create(user.id, body.title),
    {
      auth: true,
      body: OrganizationModel.titleBody,
    }
  )
  .get(
    "/:organizationId",
    ({ user, params }) =>
      OrganizationService.get(params.organizationId, user.id),
    {
      auth: true,
    }
  )
  .patch(
    "/:organizationId",
    ({ user, params, body }) =>
      OrganizationService.update(params.organizationId, user.id, body),
    { auth: true, body: OrganizationModel.updateBody }
  )
  .delete(
    "/:organizationId",
    async ({ user, params, status }) => {
      await OrganizationService.remove(params.organizationId, user.id);
      return status(204);
    },
    { auth: true }
  )
  .get(
    "/:organizationId/membership",
    ({ user, params }) =>
      OrganizationService.listMembers(params.organizationId, user.id),
    { auth: true }
  )
  .delete(
    "/:organizationId/membership/:memberId",
    async ({ user, params, status }) => {
      await OrganizationService.removeMember(
        params.organizationId,
        user.id,
        params.memberId
      );
      return status(204);
    },
    { auth: true }
  )
  .post(
    "/:organizationId/invite",
    ({ user, params, body }) =>
      InviteService.create(params.organizationId, user.id, body.email),
    { auth: true, body: InviteModel.createBody }
  )
  .get(
    "/:organizationId/invite",
    ({ user, params }) =>
      InviteService.listForOrganization(params.organizationId, user.id),
    { auth: true }
  )
  .delete(
    "/:organizationId/invite/:inviteId",
    async ({ user, params, status }) => {
      await InviteService.revoke(
        params.organizationId,
        user.id,
        params.inviteId
      );
      return status(204);
    },
    { auth: true }
  )
  .post(
    "/:organizationId/invite/:inviteId/resend",
    async ({ user, params, status }) => {
      await InviteService.resend(
        params.organizationId,
        user.id,
        params.inviteId
      );
      return status(204);
    },
    { auth: true }
  )
  .get(
    "/:organizationId/user",
    ({ user, params, query }) =>
      OrganizationService.searchUsers(
        params.organizationId,
        user.id,
        query.query
      ),
    { auth: true, query: OrganizationModel.userQuery }
  )
  .get(
    "/:organizationId/issue",
    ({ user, params }) =>
      OrganizationService.listIssues(params.organizationId, user.id),
    { auth: true }
  );
