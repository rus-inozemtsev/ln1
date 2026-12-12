"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import type { Project } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

/** The workspace's projects, each with its lead and teams. */
export function ProjectsView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const router = useRouter();
  const { data, error, notFound } = useApi<Project[]>(`/api/workspace/${workspaceId}/project`);

  let body;
  if (notFound) body = <PageStatus>Workspace not found.</PageStatus>;
  else if (error) body = <PageStatus>Could not load projects.</PageStatus>;
  else if (!data) body = <PageStatus>Loading…</PageStatus>;
  else if (data.length === 0) body = <PageStatus>No projects yet.</PageStatus>;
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
                <span>{project.teams.map((t) => t.title).join(", ")}</span>
                <span>{project.leadName ?? "No lead"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <ProjectDialog
          workspaceId={workspaceId}
          onSaved={(project) => router.push(`/${workspaceId}/project/${project.id}`)}
        />
      </div>
      {body}
    </div>
  );
}
