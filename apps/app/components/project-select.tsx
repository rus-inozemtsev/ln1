"use client";

import type { Project } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Picks an issue's project among the workspace projects that include the issue's team. */
export function ProjectSelect({
  workspaceId,
  teamId,
  value,
  onChange,
  className,
}: {
  workspaceId: string;
  teamId: string;
  /** Project id; null = no project. */
  value: string | null;
  onChange: (projectId: string | null) => void;
  className?: string;
}) {
  const t = useT();
  const { data } = useApi<Project[]>(`/api/workspace/${workspaceId}/project`);
  if (!data) return null;
  const projects = data.filter((p) => p.teams.some((t) => t.id === teamId));
  return (
    <select
      aria-label={t("Project")}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      className={className}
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
