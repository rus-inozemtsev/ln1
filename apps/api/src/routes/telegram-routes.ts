import { Elysia, t } from "elysia";
import { isBotSecret, linkChat, migrateChat, unlinkChat } from "@/lib/telegram";

const chatId = t.String({ minLength: 1 });

/** Calls from the bot container. Without the shared secret every route is a 404. */
export const telegramRoutes = new Elysia({ prefix: "/internal/telegram", detail: { hide: true } })
  .onBeforeHandle(({ request, status }) => {
    if (!isBotSecret(request.headers.get("x-bot-secret"))) return status(404, "Not Found");
  })
  .post("/link", ({ body }) => linkChat(body.code, body.chatId, body.title), {
    body: t.Object({ code: t.String({ minLength: 1 }), chatId, title: t.String() }),
  })
  .post(
    "/unlink",
    async ({ body }) => {
      await unlinkChat(body.chatId);
      return { ok: true };
    },
    { body: t.Object({ chatId }) },
  )
  .post(
    "/migrate",
    async ({ body }) => {
      await migrateChat(body.chatId, body.newChatId);
      return { ok: true };
    },
    { body: t.Object({ chatId, newChatId: chatId }) },
  );
