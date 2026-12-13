import { t } from "elysia";

export const WorkspaceModel = {
  titleBody: t.Object({ title: t.String({ minLength: 1 }) }),
  memberBody: t.Object({ email: t.String({ minLength: 1 }) }),
} as const;
