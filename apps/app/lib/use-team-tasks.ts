"use client";

import { useCallback } from "react";
import { api } from "@/lib/api";
import type { TeamWithTasks } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

/**
 * The team with its statuses and tasks, for its list and its board. `onChange` puts reordered or moved
 * tasks in the cache without a refetch; `onRevert` refetches after a failed save.
 */
export function useTeamTasks(organizationId: string, teamId: string) {
  const result = useApi(api.organization({ organizationId }).team({ teamId }));
  const { mutate } = result;
  const onChange = useCallback(
    (tasks: TeamWithTasks["tasks"]) =>
      void mutate((current) => current && { ...current, tasks }, {
        revalidate: false,
      }),
    [mutate]
  );
  const onRevert = useCallback(() => void mutate(), [mutate]);
  return { ...result, onChange, onRevert };
}
