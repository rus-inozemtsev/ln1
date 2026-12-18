import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const NotificationModel = {
  /** One team's, one organization's (its teams' included) or, with neither, all of them. */
  scope: t.Object({
    organizationId: t.Optional(t.String()),
    teamId: t.Optional(t.String()),
  }),
} as const;

export type NotificationModel = {
  [k in keyof typeof NotificationModel]: UnwrapSchema<
    (typeof NotificationModel)[k]
  >;
};
