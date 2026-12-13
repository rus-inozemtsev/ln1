import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const TeamModel = {
  createBody: t.Object({ title: t.String({ minLength: 1 }) }),
  updateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    description: t.Optional(t.String()),
  }),
} as const;

export type TeamModel = {
  [k in keyof typeof TeamModel]: UnwrapSchema<(typeof TeamModel)[k]>;
};
