import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { IssueModel } from "@/modules/issue/model";
import { IssueService } from "@/modules/issue/service";

export const issueController = new Elysia({
  prefix: "/organization/:organizationId/team/:teamId/issue",
})
  .use(authService)
  .post(
    "",
    ({ user, params, body }) =>
      IssueService.create(params.organizationId, params.teamId, user.id, body),
    { auth: true, body: IssueModel.createBody }
  )
  .put(
    "/order",
    async ({ user, params, body, status }) => {
      await IssueService.reorder(
        params.organizationId,
        params.teamId,
        user.id,
        body
      );
      return status(204);
    },
    { auth: true, body: IssueModel.orderBody }
  )
  .get(
    "/:issueId",
    ({ user, params }) =>
      IssueService.get(
        params.organizationId,
        params.teamId,
        params.issueId,
        user.id
      ),
    { auth: true }
  )
  .patch(
    "/:issueId",
    ({ user, params, body }) =>
      IssueService.update(
        params.organizationId,
        params.teamId,
        params.issueId,
        user.id,
        body
      ),
    { auth: true, body: IssueModel.updateBody }
  )
  .get(
    "/:issueId/comment",
    ({ user, params }) =>
      IssueService.listComments(
        params.organizationId,
        params.teamId,
        params.issueId,
        user.id
      ),
    { auth: true }
  )
  .post(
    "/:issueId/comment",
    ({ user, params, body }) =>
      IssueService.addComment(
        params.organizationId,
        params.teamId,
        params.issueId,
        user.id,
        body.body
      ),
    { auth: true, body: IssueModel.commentBody }
  )

  .get(
    "/:issueId/attachment",
    ({ user, params }) =>
      IssueService.listAttachments(
        params.organizationId,
        params.teamId,
        params.issueId,
        user.id
      ),
    { auth: true }
  )
  .post(
    "/:issueId/attachment",
    ({ user, params, body }) =>
      IssueService.addAttachments(
        params.organizationId,
        params.teamId,
        params.issueId,
        user.id,
        body.files
      ),
    { auth: true, body: IssueModel.attachmentBody }
  )
  .delete(
    "/:issueId/attachment/:attachmentId",
    async ({ user, params, status }) => {
      await IssueService.removeAttachment(
        params.organizationId,
        params.teamId,
        params.issueId,
        params.attachmentId,
        user.id
      );
      return status(204);
    },
    { auth: true }
  );
