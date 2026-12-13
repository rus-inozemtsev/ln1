import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const ProjectModel = {
  createBody: t.Object({
    title: t.String({ minLength: 1 }),
    teamIds: t.Array(t.String(), { minItems: 1 }),
    leadId: t.Optional(t.Nullable(t.String())),
  }),
  updateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    teamIds: t.Optional(t.Array(t.String(), { minItems: 1 })),
    leadId: t.Optional(t.Nullable(t.String())),
  }),
} as const;

export type ProjectModel = {
  [k in keyof typeof ProjectModel]: UnwrapSchema<(typeof ProjectModel)[k]>;
};
