import { t } from "elysia";
import { statusColors } from "@/lib/status-colors";

export const StatusModel = {
  statusBody: t.Object({
    title: t.String({ minLength: 1 }),
    color: t.Optional(t.Union(statusColors.map((c) => t.Literal(c)))),
  }),
  orderBody: t.Object({ ids: t.Array(t.String()) }),
} as const;
