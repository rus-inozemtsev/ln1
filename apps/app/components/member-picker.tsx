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
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Picks a workspace member (an assignee, a lead), filtered by name or email as you type. */
export function MemberPicker({
  workspaceId,
  value,
  onChange,
  label,
  placeholder,
}: {
  workspaceId: string;
  /** Accessible name, e.g. "Assignee". */
  label: string;
  /** Shown when nobody is picked, e.g. "Unassigned". */
  placeholder: string;
  /** User id; null = nobody. */
  value: string | null;
  onChange: (userId: string | null) => void;
}) {
  const t = useT();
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
      <ComboboxInput aria-label={label} placeholder={placeholder} showClear className="w-56" />
      <ComboboxContent className="w-72">
        <ComboboxEmpty>{t("No members found.")}</ComboboxEmpty>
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
