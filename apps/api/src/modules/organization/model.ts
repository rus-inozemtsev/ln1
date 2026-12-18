import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const OrganizationModel = {
  titleBody: t.Object({ title: t.String({ minLength: 1 }) }),
  updateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    description: t.Optional(t.String()),
  }),
  userQuery: t.Object({ query: t.String() }),
} as const;

export type OrganizationModel = {
  [k in keyof typeof OrganizationModel]: UnwrapSchema<
    (typeof OrganizationModel)[k]
  >;
};
