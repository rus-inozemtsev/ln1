import { Elysia } from "elysia";
import { authService } from "@/modules/auth";
import { TelegramModel } from "@/modules/telegram/model";
import { TelegramService } from "@/modules/telegram/service";

/** The organization's chat and each team's: anyone in the organization sees it, owners and admins change it. */
export const telegramController = new Elysia({
  prefix: "/organization/:organizationId",
})
  .use(authService)
  .get(
    "/telegram",
    ({ user, params }) =>
      TelegramService.get(params.organizationId, null, user.id),
    {
      auth: true,
    }
  )
  .post(
    "/telegram/link",
    async ({ user, params }) => ({
      url: await TelegramService.createLinkUrl(
        await TelegramService.manage(params.organizationId, null, user.id)
      ),
    }),
    { auth: true }
  )
  .delete(
    "/telegram",
    async ({ user, params, status }) => {
      await TelegramService.unlinkTarget(
        await TelegramService.manage(params.organizationId, null, user.id)
      );
      return status(204);
    },
    { auth: true }
  )
  .get(
    "/team/:teamId/telegram",
    ({ user, params }) =>
      TelegramService.get(params.organizationId, params.teamId, user.id),
    { auth: true }
  )
  .post(
    "/team/:teamId/telegram/link",
    async ({ user, params }) => ({
      url: await TelegramService.createLinkUrl(
        await TelegramService.manage(
          params.organizationId,
          params.teamId,
          user.id
        )
      ),
    }),
    { auth: true }
  )
  .delete(
    "/team/:teamId/telegram",
    async ({ user, params, status }) => {
      await TelegramService.unlinkTarget(
        await TelegramService.manage(
          params.organizationId,
          params.teamId,
          user.id
        )
      );
      return status(204);
    },
    { auth: true }
  );

/** Calls from the bot container. Without the shared secret every route is a 404. */
export const telegramBotController = new Elysia({
  prefix: "/internal/telegram",
  detail: { hide: true },
})
  .onBeforeHandle(({ request, status }) => {
    if (!TelegramService.isBotSecret(request.headers.get("x-bot-secret"))) {
      return status(404, "Not Found");
    }
  })
  .post(
    "/link",
    ({ body }) => TelegramService.linkChat(body.code, body.chatId, body.title),
    {
      body: TelegramModel.linkBody,
    }
  )
  .post(
    "/unlink",
    async ({ body }) => {
      await TelegramService.unlinkChat(body.chatId);
      return { ok: true };
    },
    { body: TelegramModel.unlinkBody }
  )
  .post(
    "/migrate",
    async ({ body }) => {
      await TelegramService.migrateChat(body.chatId, body.newChatId);
      return { ok: true };
    },
    { body: TelegramModel.migrateBody }
  );
