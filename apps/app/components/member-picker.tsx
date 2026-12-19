"use client";

import { useCallback } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { api } from "@/lib/api";
import type { Member } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

function filterMember(member: Member, query: string) {
  const q = query.trim().toLowerCase();
  return (
    member.name.toLowerCase().includes(q) ||
    member.email.toLowerCase().includes(q)
  );
}

function isSameMember(a: Member, b: Member) {
  return a.userId === b.userId;
}

function memberName(member: Member) {
  return member.name;
}

function renderMember(member: Member) {
  return (
    <ComboboxItem key={member.userId} value={member}>
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{member.name}</span>
        <span className="text-muted-foreground truncate text-xs">
          {member.email}
        </span>
      </span>
    </ComboboxItem>
  );
}

/** Picks an organization member (an assignee, a lead), filtered by name or email as you type. */
export function MemberPicker({
  organizationId,
  value,
  onChange,
  label,
  placeholder,
  id,
}: {
  organizationId: string;
  /** For a `<label htmlFor>`. */
  id?: string;
  /** Accessible name, e.g. "Assignee". */
  label: string;
  /** Shown when nobody is picked, e.g. "Unassigned". */
  placeholder: string;
  /** User id; null = nobody. */
  value: string | null;
  onChange: (userId: string | null) => void;
}) {
  const t = useT();
  const { data: members } = useApi(
    api.organization({ organizationId }).membership
  );
  const onValueChange = useCallback(
    (member: Member | null) => onChange(member?.userId ?? null),
    [onChange]
  );
  if (!members) {
    return null;
  }
  const selected = members.find((m) => m.userId === value) ?? null;

  return (
    <Combobox
      filter={filterMember}
      isItemEqualToValue={isSameMember}
      items={members}
      itemToStringLabel={memberName}
      onValueChange={onValueChange}
      value={selected}
    >
      <ComboboxInput
        aria-label={label}
        className="w-56"
        id={id}
        placeholder={placeholder}
        showClear
      />
      <ComboboxContent className="w-72">
        <ComboboxEmpty>{t("No members found.")}</ComboboxEmpty>
        <ComboboxList>{renderMember}</ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
