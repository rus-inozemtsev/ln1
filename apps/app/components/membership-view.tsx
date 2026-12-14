"use client";

import { Trash2Icon } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { use, useCallback, useState } from "react";
import { FormDialog } from "@/components/form-dialog";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import type { Member, UserHit } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const INVITE_ERRORS: Record<number, string> = {
  404: "Workspace not found",
  409: "Already a member or invited",
  422: "Enter a valid email",
};

function hitEmail(hit: UserHit) {
  return hit.email;
}

function renderHit(hit: UserHit) {
  return (
    <ComboboxItem key={hit.userId} value={hit}>
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{hit.name}</span>
        <span className="text-muted-foreground truncate text-xs">
          {hit.email}
        </span>
      </span>
    </ComboboxItem>
  );
}

/** "Remove" button and confirmation modal for one member. */
function RemoveMemberDialog({
  url,
  member,
  onRemoved,
}: {
  url: string;
  member: Member;
  onRemoved: () => void;
}) {
  const send = useSend();
  const t = useT();
  const onSubmit = useCallback(async () => {
    const res = await send("DELETE", `${url}/${member.userId}`);
    // 404 means they are already gone: treat as done.
    if (!res || (!res.ok && res.status !== 404)) {
      return t(
        res?.status === 403
          ? "Only owners and admins can remove members"
          : "Could not remove member"
      );
    }
    onRemoved();
  }, [member.userId, onRemoved, send, t, url]);

  return (
    <FormDialog
      description={t("Remove {name} from the workspace?", {
        name: member.name,
      })}
      destructive
      onSubmit={onSubmit}
      pendingLabel={t("Removing…")}
      submitLabel={t("Remove")}
      title={t("Remove member")}
      trigger={
        <>
          <Trash2Icon />
          <span className="sr-only">{t("Remove")}</span>
        </>
      }
    />
  );
}

/** Workspace members, with removal, and a form that invites an existing user found by email. */
export function MembershipView({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const send = useSend();
  const t = useT();
  const url = `/api/workspace/${workspaceId}/membership`;
  const { data, error, mutate } = useApi<Member[]>(url);
  const [email, setEmail] = useState("");
  const query = email.trim();
  const { data: hits } = useApi<UserHit[]>(
    query.length >= 2
      ? `/api/workspace/${workspaceId}/user?${new URLSearchParams({ query })}`
      : null,
    { keepPreviousData: true }
  );
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const [pending, setPending] = useState(false);
  const refresh = useCallback(() => void mutate(), [mutate]);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!query) {
        return;
      }
      setPending(true);
      setMessage(undefined);
      const res = await send("POST", `/api/workspace/${workspaceId}/invite`, {
        email: query,
      });
      setPending(false);
      if (!res?.ok) {
        setMessage({
          error: true,
          text: t(INVITE_ERRORS[res?.status ?? 0] ?? "Could not invite"),
        });
        return;
      }
      setMessage({
        error: false,
        text: t("Invite sent to {email}", { email: query }),
      });
      setEmail("");
    },
    [query, send, t, workspaceId]
  );

  let body: ReactNode;
  if (error || !data) {
    body = (
      <QueryStatus
        error={error}
        failed="Could not load members."
        notFound="Workspace not found."
      />
    );
  } else {
    body = (
      <>
        <form className="flex flex-col gap-2" onSubmit={onSubmit}>
          <div className="flex gap-2">
            <Combobox
              filter={null}
              // A typed email of someone without an account is invited too.
              inputValue={email}
              items={query.length >= 2 ? (hits ?? []) : []}
              itemToStringLabel={hitEmail}
              onInputValueChange={setEmail}
            >
              <ComboboxInput
                aria-label={t("Email")}
                className="flex-1"
                placeholder={t("Email")}
                showTrigger={false}
              />
              <ComboboxContent>
                <ComboboxList>{renderHit}</ComboboxList>
              </ComboboxContent>
            </Combobox>
            <Button disabled={pending || !query} type="submit">
              {pending ? t("Inviting…") : t("Invite")}
            </Button>
          </div>
          {message ? (
            <p
              className={
                message.error
                  ? "text-destructive text-sm"
                  : "text-muted-foreground text-sm"
              }
            >
              {message.text}
            </p>
          ) : null}
        </form>
        <ul className="flex flex-col">
          {data.map((member) => (
            <li
              className="hover:bg-muted flex items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm"
              key={member.userId}
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{member.name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {member.email}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-muted-foreground text-xs">
                  {member.role}
                </span>
                {member.role === "owner" ? null : (
                  <RemoveMemberDialog
                    member={member}
                    onRemoved={refresh}
                    url={url}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return <div className="flex flex-col gap-4">{body}</div>;
}
