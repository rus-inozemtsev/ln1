import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const WorkspaceModel = {
  titleBody: t.Object({ title: t.String({ minLength: 1 }) }),
  updateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    description: t.Optional(t.String()),
  }),
  memberBody: t.Object({ email: t.String({ minLength: 1 }) }),
} as const;

export type WorkspaceModel = {
  [k in keyof typeof WorkspaceModel]: UnwrapSchema<(typeof WorkspaceModel)[k]>;
};
