// The API's response types, inferred from its routes through the Eden client: never written by hand.
import type { api } from "@/lib/api";
import type { ApiData } from "@/lib/use-api";

type OrganizationRoute = ReturnType<typeof api.organization>;
type TeamRoute = ReturnType<OrganizationRoute["team"]>;
type TaskRoute = ReturnType<TeamRoute["task"]>;
type DriveRoute = ReturnType<typeof api.drive>;

export type Organization = ApiData<typeof api.organization>[number];
export type OrganizationWithTeams = ApiData<OrganizationRoute>;
export type TeamSummary = OrganizationWithTeams["teams"][number];
export type TeamWithTasks = ApiData<TeamRoute>;
export type Team = TeamWithTasks;
export type TaskSummary = TeamWithTasks["tasks"][number];
export type Status = ApiData<TeamRoute["status"]>[number];
export type OrganizationTask = ApiData<OrganizationRoute["task"]>[number];
export type Task = ApiData<TaskRoute>;
export type Comment = ApiData<TaskRoute["comment"]>[number];
export type Attachment = ApiData<TaskRoute["attachment"]>[number];
export type Member = ApiData<OrganizationRoute["membership"]>[number];
export type UserHit = ApiData<OrganizationRoute["user"]>[number];
export type PendingInvite = ApiData<OrganizationRoute["invite"]>[number];
export type Invite = ApiData<ReturnType<typeof api.invite>>;
export type Project = ApiData<OrganizationRoute["project"]>[number];
export type ProjectWithTasks = ApiData<
  ReturnType<OrganizationRoute["project"]>
>;
export type FolderContents = ApiData<DriveRoute["folder"]>;
export type FolderSummary = FolderContents["folders"][number];
export type Document = ApiData<ReturnType<DriveRoute["document"]>>;
export type TelegramSettings = ApiData<OrganizationRoute["telegram"]>;
export type Notification = ApiData<typeof api.notification>[number];
export type UnreadCount = ApiData<typeof api.notification.unread>[number];
export type PersonalTask = ApiData<typeof api.personal.task>[number];
