import { t } from "elysia";
import type { StatusColor } from "@/lib/status-colors";
import { statusColors } from "@/lib/status-colors";

export const StatusModel = {
  statusBody: t.Object({
    title: t.String({ minLength: 1 }),
    // Cast to a tuple: over a plain array `t.Union` loses the literal types Eden reads.
    // Not `t.UnionEnum`, which fills a missing color with the first one.
    color: t.Optional(
      t.Union(
        statusColors.map((c) => t.Literal(c)) as [
          ReturnType<typeof t.Literal<StatusColor>>,
        ]
      )
    ),
  }),
  orderBody: t.Object({ ids: t.Array(t.String()) }),
} as const;
