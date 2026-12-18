"use client";

import type { ChangeEvent } from "react";
import { useCallback } from "react";
import type { Project } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Picks an issue's project among the organization projects that include the issue's team. */
export function ProjectSelect({
  organizationId,
  teamId,
  value,
  onChange,
  className,
  id,
}: {
  organizationId: string;
  teamId: string;
  /** Project id; null = no project. */
  value: string | null;
  onChange: (projectId: string | null) => void;
  className?: string;
  id?: string;
}) {
  const t = useT();
  const { data } = useApi<Project[]>(
    `/api/organization/${organizationId}/project`
  );
  const onSelectChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => onChange(e.target.value || null),
    [onChange]
  );
  if (!data) {
    return null;
  }
  const projects = data.filter((p) =>
    p.teams.some((team) => team.id === teamId)
  );
  return (
    <select
      aria-label={t("Project")}
      className={className}
      id={id}
      onChange={onSelectChange}
      value={value ?? ""}
    >
      <option value="">{t("No project")}</option>
      {projects.map((project) => (
        <option key={project.id} value={project.id}>
          {project.title}
        </option>
      ))}
    </select>
  );
}
