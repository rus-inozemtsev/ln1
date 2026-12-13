import { t } from "elysia";

export const FileModel = {
  uploadBody: t.Object({ file: t.File({ maxSize: "10m" }) }),
} as const;
