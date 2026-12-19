import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  status as statusTable,
  task,
  team,
  user as userTable,
} from "@/db/tables";

/** Tasks as lists show them, with status, team and assignee; callers add `.where()` and `.orderBy()`. */
export function taskSummaries() {
  return db
    .select({
      id: task.id,
      title: task.title,
      statusId: task.statusId,
      statusTitle: statusTable.title,
      statusColor: statusTable.color,
      teamId: team.id,
      teamTitle: team.title,
      assigneeId: task.assigneeId,
      assigneeName: userTable.name,
    })
    .from(task)
    .innerJoin(team, eq(task.teamId, team.id))
    .leftJoin(statusTable, eq(task.statusId, statusTable.id))
    .leftJoin(userTable, eq(task.assigneeId, userTable.id));
}
