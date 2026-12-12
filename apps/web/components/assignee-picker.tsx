"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import type { Member } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

/** Picks an issue's assignee from the workspace members, filtered by name or email as you type. */
export function AssigneePicker({
  workspaceId,
  value,
  onChange,
}: {
  workspaceId: string;
  /** Assignee user id; null = unassigned. */
  value: string | null;
  onChange: (userId: string | null) => void;
}) {
  const { data: members } = useApi<Member[]>(`/api/workspace/${workspaceId}/membership`);
  if (!members) return null;
  const selected = members.find((m) => m.userId === value) ?? null;

  return (
    <Combobox
      items={members}
      value={selected}
      onValueChange={(member) => onChange(member?.userId ?? null)}
      itemToStringLabel={(member) => member.name}
      isItemEqualToValue={(a, b) => a.userId === b.userId}
      filter={(member, query) => {
        const q = query.trim().toLowerCase();
        return member.name.toLowerCase().includes(q) || member.email.toLowerCase().includes(q);
      }}
    >
      <ComboboxInput aria-label="Assignee" placeholder="Unassigned" showClear className="w-56" />
      <ComboboxContent className="w-72">
        <ComboboxEmpty>No members found.</ComboboxEmpty>
        <ComboboxList>
          {(member: Member) => (
            <ComboboxItem key={member.userId} value={member}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{member.name}</span>
                <span className="truncate text-xs text-muted-foreground">{member.email}</span>
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
