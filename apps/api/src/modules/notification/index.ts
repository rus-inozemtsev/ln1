import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { NotificationModel } from "@/modules/notification/model";
import { NotificationService } from "@/modules/notification/service";

export const notificationController = new Elysia({ prefix: "/notification" })
  .use(authService)
  .get("", ({ user, query }) => NotificationService.list(user.id, query), {
    auth: true,
    query: NotificationModel.scope,
  })
  .get("/unread", ({ user }) => NotificationService.unread(user.id), {
    auth: true,
  })
  .post(
    "/read",
    async ({ user, body, status }) => {
      await NotificationService.markRead(user.id, body);
      return status(204);
    },
    { auth: true, body: NotificationModel.scope }
  );
