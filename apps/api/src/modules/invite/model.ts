import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const InviteModel = {
  createBody: t.Object({ email: t.String({ format: "email" }) }),
} as const;

export type InviteModel = {
  [k in keyof typeof InviteModel]: UnwrapSchema<(typeof InviteModel)[k]>;
};
