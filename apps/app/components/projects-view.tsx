"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Project } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { PageHeader } from "@/components/page-header";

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
      <div className="flex flex-col text-sm">
        <div className="grid grid-cols-[1fr_auto] gap-4 rounded-lg bg-muted px-3 py-2 font-medium text-muted-foreground sm:grid-cols-[1fr_12rem_12rem]">
          <span>{t("Name")}</span>
          <span className="hidden sm:block">{t("Teams")}</span>
          <span>{t("Lead")}</span>
        </div>
        <ul className="flex flex-col">
          {data.map((project) => (
            <li key={project.id}>
              <Link
                href={`/${workspaceId}/project/${project.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-lg px-3 py-2 hover:bg-muted sm:grid-cols-[1fr_12rem_12rem]"
              >
                <span className="truncate font-medium">{project.title}</span>
                <span className="hidden truncate text-muted-foreground sm:block">
                  {project.teams.map((team) => team.title).join(", ")}
                </span>
                <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                  <Avatar size="sm">
                    <AvatarFallback className="text-[0.625rem]">
                      {project.leadName ? project.leadName.slice(0, 2).toUpperCase() : "–"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden truncate sm:inline">
                    {project.leadName ?? t("No lead")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Projects") }]}>
        <ProjectDialog
          workspaceId={workspaceId}
          onSaved={(project) => router.push(`/${workspaceId}/project/${project.id}`)}
        />
      </PageHeader>
      {body}
    </div>
  );
}
