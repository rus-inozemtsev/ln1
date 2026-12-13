import { t } from "elysia";

const chatId = t.String({ minLength: 1 });

export const TelegramModel = {
  linkBody: t.Object({
    code: t.String({ minLength: 1 }),
    chatId,
    title: t.String(),
  }),
  unlinkBody: t.Object({ chatId }),
  migrateBody: t.Object({ chatId, newChatId: chatId }),
} as const;
