import { t } from "elysia";

export const StatusModel = {
  titleBody: t.Object({ title: t.String({ minLength: 1 }) }),
  orderBody: t.Object({ ids: t.Array(t.String()) }),
} as const;
