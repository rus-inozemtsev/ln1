import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { TaskModel } from "@/modules/task/model";
import { TaskService } from "@/modules/task/service";

export const taskController = new Elysia({
  prefix: "/organization/:organizationId/team/:teamId/task",
})
  .use(authService)
  .post(
    "",
    ({ user, params, body }) =>
      TaskService.create(params.organizationId, params.teamId, user.id, body),
    { auth: true, body: TaskModel.createBody }
  )
  .put(
    "/order",
    async ({ user, params, body, status }) => {
      await TaskService.reorder(
        params.organizationId,
        params.teamId,
        user.id,
        body
      );
      return status(204);
    },
    { auth: true, body: TaskModel.orderBody }
  )
  .get(
    "/:taskId",
    ({ user, params }) =>
      TaskService.get(
        params.organizationId,
        params.teamId,
        params.taskId,
        user.id
      ),
    { auth: true }
  )
  .patch(
    "/:taskId",
    ({ user, params, body }) =>
      TaskService.update(
        params.organizationId,
        params.teamId,
        params.taskId,
        user.id,
        body
      ),
    { auth: true, body: TaskModel.updateBody }
  )
  .get(
    "/:taskId/comment",
    ({ user, params }) =>
      TaskService.listComments(
        params.organizationId,
        params.teamId,
        params.taskId,
        user.id
      ),
    { auth: true }
  )
  .post(
    "/:taskId/comment",
    ({ user, params, body }) =>
      TaskService.addComment(
        params.organizationId,
        params.teamId,
        params.taskId,
        user.id,
        body.body
      ),
    { auth: true, body: TaskModel.commentBody }
  )

  .get(
    "/:taskId/attachment",
    ({ user, params }) =>
      TaskService.listAttachments(
        params.organizationId,
        params.teamId,
        params.taskId,
        user.id
      ),
    { auth: true }
  )
  .post(
    "/:taskId/attachment",
    ({ user, params, body }) =>
      TaskService.addAttachments(
        params.organizationId,
        params.teamId,
        params.taskId,
        user.id,
        body.files
      ),
    { auth: true, body: TaskModel.attachmentBody }
  )
  .delete(
    "/:taskId/attachment/:attachmentId",
    async ({ user, params, status }) => {
      await TaskService.removeAttachment(
        params.organizationId,
        params.teamId,
        params.taskId,
        params.attachmentId,
        user.id
      );
      return status(204);
    },
    { auth: true }
  );

/** Tasks across an organization's teams. */
export const organizationTaskController = new Elysia({
  prefix: "/organization/:organizationId/task",
})
  .use(authService)
  .get(
    "/search",
    ({ user, params, query }) =>
      TaskService.search(params.organizationId, user.id, query.q),
    { auth: true, query: TaskModel.searchQuery }
  );

/** The user's own tasks, outside any team. */
export const personalTaskController = new Elysia({ prefix: "/personal/task" })
  .use(authService)
  .get("", ({ user }) => TaskService.listPersonal(user.id), { auth: true })
  .post("", ({ user, body }) => TaskService.createPersonal(user.id, body), {
    auth: true,
    body: TaskModel.personalCreateBody,
  })
  .get(
    "/:taskId",
    ({ user, params }) => TaskService.getPersonal(params.taskId, user.id),
    { auth: true }
  )
  .patch(
    "/:taskId",
    ({ user, params, body }) =>
      TaskService.updatePersonal(params.taskId, user.id, body),
    { auth: true, body: TaskModel.personalUpdateBody }
  );
