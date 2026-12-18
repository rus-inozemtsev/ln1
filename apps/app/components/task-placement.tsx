"use client";

import type { ChangeEvent } from "react";
import { useCallback } from "react";
import type {
  Organization,
  OrganizationWithTeams,
  PersonalTask,
} from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

const selectClass =
  "h-7 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A personal task's organization, while none is picked, then a team of it (which moves the task there). */
export function TaskPlacement({
  task,
  onMove,
}: {
  task: PersonalTask;
  onMove: (
    taskId: string,
    change: { organizationId?: string; teamId?: string }
  ) => void;
}) {
  const t = useT();
  const { data: organizations = [] } =
    useApi<Organization[]>("/api/organization");
  const { data: organization } = useApi<OrganizationWithTeams>(
    task.organizationId ? `/api/organization/${task.organizationId}` : null
  );
  const onOrganization = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) =>
      e.target.value && onMove(task.id, { organizationId: e.target.value }),
    [onMove, task.id]
  );
  const onTeam = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) =>
      e.target.value && onMove(task.id, { teamId: e.target.value }),
    [onMove, task.id]
  );

  if (!task.organizationId) {
    return (
      <select
        aria-label={t("Organization")}
        className={selectClass}
        onChange={onOrganization}
        value=""
      >
        <option value="">{t("Pick an organization")}</option>
        {organizations.map((o) => (
          <option key={o.id} value={o.id}>
            {o.title}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-xs">
        {task.organizationTitle}
      </span>
      {organization?.teams.length ? (
        <select
          aria-label={t("Team")}
          className={selectClass}
          onChange={onTeam}
          value=""
        >
          <option value="">{t("Move to a team")}</option>
          {organization.teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.title}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}
