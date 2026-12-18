import { Bot } from "gramio";

const { BOT_TOKEN: token, API_URL: apiUrl, BOT_API_SECRET: secret } = Bun.env;

// Locally there is usually no token: polling with the production one would steal its updates.
if (!token) {
  console.log("BOT_TOKEN is not set, bot is off");
  process.exit(0);
}
if (!(apiUrl && secret)) {
  throw new Error("API_URL and BOT_API_SECRET must be set");
}

type LinkResult =
  | { result: "linked"; title: string }
  | { result: "taken"; title: string }
  | { result: "expired" };

/** POSTs to the API's internal Telegram routes. */
const api = async <T>(
  path: string,
  body: Record<string, string>
): Promise<T> => {
  const res = await fetch(`${apiUrl}/internal/telegram/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-bot-secret": secret },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`API ${path}: ${res.status}`);
  }
  return res.json() as Promise<T>;
};

const bot = new Bot(token)
  // `startgroup` links arrive in the group as `/start@bot <code>`.
  .command("start", async (ctx) => {
    if (ctx.chat.type !== "group" && ctx.chat.type !== "supergroup") {
      return ctx.send(
        "Open the organization or team settings in ln1 and click “Link Telegram chat”."
      );
    }
    if (!ctx.args) {
      return;
    }
    const res = await api<LinkResult>("link", {
      code: ctx.args,
      chatId: String(ctx.chat.id),
      title: ctx.chat.title ?? "",
    });
    if (res.result === "linked") {
      return ctx.send(`This chat is now linked to ${res.title} in ln1.`);
    }
    if (res.result === "taken") {
      return ctx.send(
        `This chat is already linked to ${res.title}. Unlink it there first.`
      );
    }
    return ctx.send(
      "This link has expired. Open the settings in ln1 and try again."
    );
  })
  .on("my_chat_member", async (ctx) => {
    const { status } = ctx.newChatMember;
    if (status === "left" || status === "kicked") {
      await api("unlink", { chatId: String(ctx.chat.id) });
    }
  })
  .on("migrate_to_chat_id", async (ctx) => {
    await api("migrate", {
      chatId: String(ctx.chat.id),
      newChatId: String(ctx.migrateToChatId),
    });
  })
  .onError(({ kind, error }) => console.error(kind, error))
  .onStart(({ info }) => console.log(`Bot @${info.username} started`));

bot.start();
