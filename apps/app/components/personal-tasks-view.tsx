"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import { TaskList } from "@/components/task-list";
import { TaskPlacement } from "@/components/task-placement";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { PersonalTask } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** The user's own tasks, outside any team; always assigned to them. */
export function PersonalTasksView({
  organizationId,
}: {
  organizationId: string;
}) {
  const t = useT();
  const send = useSend();
  const { data, error, mutate } = useApi(api.personal.task);
  const [failed, setFailed] = useState<string | null>(null);

  const move = useCallback(
    async (
      taskId: string,
      change: { organizationId?: string; teamId?: string }
    ) => {
      setFailed(null);
      const res = await send(api.personal.task({ taskId }).patch(change));
      if (!res?.response.ok) {
        setFailed(t("Could not save task"));
      }
      await mutate();
    },
    [mutate, send, t]
  );
  const href = useCallback(
    (task: PersonalTask) => `/${organizationId}/personal/task/${task.id}`,
    [organizationId]
  );
  const footer = useCallback(
    (task: PersonalTask) => <TaskPlacement onMove={move} task={task} />,
    [move]
  );

  let content: ReactNode;
  if (error || !data) {
    content = <QueryStatus error={error} failed="Could not load tasks." />;
  } else if (data.length === 0) {
    content = <PageStatus>{t("No tasks yet.")}</PageStatus>;
  } else {
    content = (
      <TaskList
        footer={footer}
        href={href}
        organizationId={organizationId}
        tasks={data}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Tasks") }]}>
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${organizationId}/personal/task/new`}
        >
          <PlusIcon />
          {t("New task")}
        </Link>
      </PageHeader>
      {failed ? <p className="text-destructive text-sm">{failed}</p> : null}
      {content}
    </div>
  );
}
