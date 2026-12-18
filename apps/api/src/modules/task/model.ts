import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const TaskModel = {
  createBody: t.Object({
    title: t.String({ minLength: 1 }),
    description: t.Optional(t.String()),
    assigneeId: t.Optional(t.Nullable(t.String())),
    projectId: t.Optional(t.Nullable(t.String())),
    statusId: t.Optional(t.Nullable(t.String())),
  }),
  updateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    description: t.Optional(t.String()),
    statusId: t.Optional(t.Nullable(t.String())),
    assigneeId: t.Optional(t.Nullable(t.String())),
    projectId: t.Optional(t.Nullable(t.String())),
    deadEnds: t.Optional(t.String()),
    findings: t.Optional(t.String()),
  }),
  searchQuery: t.Object({ q: t.String({ minLength: 1 }) }),
  /** `ids` in their new order. With `statusId` (a board column; null = no status) they all move to it. */
  orderBody: t.Object({
    statusId: t.Optional(t.Nullable(t.String())),
    ids: t.Array(t.String()),
  }),
  personalCreateBody: t.Object({
    title: t.String({ minLength: 1 }),
    description: t.Optional(t.String()),
  }),
  /** A team moves the task into it, out of the personal list. */
  personalUpdateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    description: t.Optional(t.String()),
    organizationId: t.Optional(t.String()),
    teamId: t.Optional(t.String()),
  }),
  commentBody: t.Object({ body: t.String({ minLength: 1 }) }),
  attachmentBody: t.Object({
    // Cloudflare, in front of the site, refuses requests over 100 MB.
    files: t.Files({ maxSize: "95m", minItems: 1 }),
  }),
} as const;

export type TaskModel = {
  [k in keyof typeof TaskModel]: UnwrapSchema<(typeof TaskModel)[k]>;
};
