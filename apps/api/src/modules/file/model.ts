import { t } from "elysia";

export const FileModel = {
  uploadBody: t.Object({ file: t.File({ maxSize: "10m" }) }),
  logBody: t.Record(t.String(), t.Unknown()),
} as const;
