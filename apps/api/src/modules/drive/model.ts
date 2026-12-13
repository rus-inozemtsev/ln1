import type { UnwrapSchema } from "elysia";
import { t } from "elysia";

export const DriveModel = {
  folderBody: t.Object({
    title: t.String({ minLength: 1 }),
    parentId: t.Optional(t.Nullable(t.String())),
  }),
  renameBody: t.Object({ title: t.String({ minLength: 1 }) }),
  documentBody: t.Object({
    title: t.String({ minLength: 1 }),
    folderId: t.Optional(t.Nullable(t.String())),
  }),
  documentUpdateBody: t.Object({
    title: t.Optional(t.String({ minLength: 1 })),
    content: t.Optional(t.String()),
  }),
} as const;

export type DriveModel = {
  [k in keyof typeof DriveModel]: UnwrapSchema<(typeof DriveModel)[k]>;
};
