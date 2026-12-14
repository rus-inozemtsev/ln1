import { Elysia } from "elysia";
import { driveController } from "@/modules/drive";
import { fileController } from "@/modules/file";
import { inviteController } from "@/modules/invite";
import { issueController } from "@/modules/issue";
import { notificationController } from "@/modules/notification";
import { projectController } from "@/modules/project";
import { statusController } from "@/modules/status";
import { teamController } from "@/modules/team";
import { telegramController } from "@/modules/telegram";
import { workspaceController } from "@/modules/workspace";

/** The REST routes users call, over HTTP or in-process from MCP tools. */
export const api = new Elysia()
  .use(workspaceController)
  .use(teamController)
  .use(issueController)
  .use(statusController)
  .use(projectController)
  .use(fileController)
  .use(driveController)
  .use(inviteController)
  .use(notificationController)
  .use(telegramController);
