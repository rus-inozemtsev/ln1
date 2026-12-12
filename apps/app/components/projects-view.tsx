"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import type { Project } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** The workspace's projects, each with its lead and teams. */
export function ProjectsView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const router = useRouter();
  const t = useT();
  const { data, error, notFound } = useApi<Project[]>(`/api/workspace/${workspaceId}/project`);

  let body;
  if (notFound) body = <PageStatus>{t("Workspace not found.")}</PageStatus>;
  else if (error) body = <PageStatus>{t("Could not load projects.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else if (data.length === 0) body = <PageStatus>{t("No projects yet.")}</PageStatus>;
  else
    body = (
      <ul className="flex flex-col gap-2">
        {data.map((project) => (
          <li key={project.id}>
            <Link
              href={`/${workspaceId}/project/${project.id}`}
              className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
            >
              <span className="truncate">{project.title}</span>
              <span className="flex shrink-0 gap-3 text-muted-foreground">
                <span>{project.teams.map((team) => team.title).join(", ")}</span>
                <span>{project.leadName ?? t("No lead")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t("Projects")}</h1>
        <ProjectDialog
          workspaceId={workspaceId}
          onSaved={(project) => router.push(`/${workspaceId}/project/${project.id}`)}
        />
      </div>
      {body}
    </div>
  );
}
