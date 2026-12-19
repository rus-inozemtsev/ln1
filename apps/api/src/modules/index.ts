import { Elysia } from "elysia";
import { annotationController } from "@/modules/annotation";
import { driveController } from "@/modules/drive";
import { fileController } from "@/modules/file";
import { inviteController } from "@/modules/invite";
import { notificationController } from "@/modules/notification";
import { organizationController } from "@/modules/organization";
import { projectController } from "@/modules/project";
import { statusController } from "@/modules/status";
import {
  organizationTaskController,
  personalTaskController,
  taskController,
} from "@/modules/task";
import { teamController } from "@/modules/team";
import { telegramController } from "@/modules/telegram";

/** The REST routes users call, over HTTP or in-process from MCP tools. */
export const api = new Elysia()
  .use(organizationController)
  .use(teamController)
  .use(taskController)
  .use(organizationTaskController)
  .use(personalTaskController)
  .use(statusController)
  .use(projectController)
  .use(fileController)
  .use(annotationController)
  .use(driveController)
  .use(inviteController)
  .use(notificationController)
  .use(telegramController);

/** The type of `api` for Eden Treaty clients. */
export type Api = typeof api;
