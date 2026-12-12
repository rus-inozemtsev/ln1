import { Bot } from "gramio";

const bot = new Bot(Bun.env.BOT_TOKEN!).onStart(({ info }) =>
  console.log(`Bot @${info.username} started`),
);

bot.start();
