"use client";

import { Trash2Icon, XIcon } from "lucide-react";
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
import { api } from "@/lib/api";
import type { Member, PendingInvite, UserHit } from "@/lib/api-types";
import { useLocale, useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const INVITE_ERRORS: Record<number, string> = {
  404: "Organization not found",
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
  organizationId,
  member,
  onRemoved,
}: {
  organizationId: string;
  member: Member;
  onRemoved: () => void;
}) {
  const send = useSend();
  const t = useT();
  const onSubmit = useCallback(async () => {
    const res = await send(
      api
        .organization({ organizationId })
        .membership({ memberId: member.userId })
        .delete()
    );
    // 404 means they are already gone: treat as done.
    if (!res || (!res.response.ok && res.status !== 404)) {
      return t(
        res?.status === 403
          ? "Only owners and admins can remove members"
          : "Could not remove member"
      );
    }
    onRemoved();
  }, [member.userId, onRemoved, send, t, organizationId]);

  return (
    <FormDialog
      description={t("Remove {name} from the organization?", {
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

/** Sends a pending invite's email again, once a minute at most; says "Sent" after, or why not. */
function ResendInviteButton({
  organizationId,
  inviteId,
  onSent,
}: {
  organizationId: string;
  inviteId: string;
  onSent: () => void;
}) {
  const send = useSend();
  const t = useT();
  const [state, setState] = useState<
    "idle" | "pending" | "sent" | "wait" | "failed"
  >("idle");
  const onClick = useCallback(async () => {
    setState("pending");
    const res = await send(
      api.organization({ organizationId }).invite({ inviteId }).resend.post()
    );
    if (res?.response.ok) {
      setState("sent");
      onSent();
    } else {
      setState(res?.status === 429 ? "wait" : "failed");
    }
  }, [onSent, send, organizationId, inviteId]);
  const labels = {
    idle: "Resend",
    pending: "Sending…",
    sent: "Sent",
    wait: "Resend in a minute",
    failed: "Could not send, retry",
  };

  return (
    <Button
      className={state === "failed" ? "text-destructive" : undefined}
      disabled={state === "pending" || state === "sent"}
      onClick={onClick}
      size="sm"
      variant="ghost"
    >
      {t(labels[state])}
    </Button>
  );
}

/** "Revoke" button and confirmation modal for one pending invite. */
function RevokeInviteDialog({
  organizationId,
  invite,
  onRevoked,
}: {
  organizationId: string;
  invite: PendingInvite;
  onRevoked: () => void;
}) {
  const send = useSend();
  const t = useT();
  const onSubmit = useCallback(async () => {
    const res = await send(
      api
        .organization({ organizationId })
        .invite({ inviteId: invite.id })
        .delete()
    );
    // 404 means it is already gone (answered or revoked): treat as done.
    if (!res || (!res.response.ok && res.status !== 404)) {
      return t("Could not revoke invite");
    }
    onRevoked();
  }, [invite.id, onRevoked, send, t, organizationId]);

  return (
    <FormDialog
      description={t(
        "Revoke the invite to {email}? The link in the email stops working.",
        { email: invite.email }
      )}
      destructive
      onSubmit={onSubmit}
      pendingLabel={t("Revoking…")}
      submitLabel={t("Revoke")}
      title={t("Revoke invite")}
      trigger={
        <>
          <XIcon />
          <span className="sr-only">{t("Revoke")}</span>
        </>
      }
    />
  );
}

/** Organization members, with removal, pending invites, with revoking, and a form that invites an existing user found by email. */
export function MembershipView({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = use(params);
  const send = useSend();
  const t = useT();
  const locale = useLocale();
  const organization = api.organization({ organizationId });
  const { data, error, mutate } = useApi(organization.membership);
  const [email, setEmail] = useState("");
  const query = email.trim();
  const { data: hits } = useApi(
    query.length >= 2 ? organization.user : null,
    { query: { query } },
    { keepPreviousData: true }
  );
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const [pending, setPending] = useState(false);
  const refresh = useCallback(() => void mutate(), [mutate]);
  const { data: invites, mutate: mutateInvites } = useApi(organization.invite);
  const refreshInvites = useCallback(
    () => void mutateInvites(),
    [mutateInvites]
  );

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!query) {
        return;
      }
      setPending(true);
      setMessage(undefined);
      const res = await send(
        api.organization({ organizationId }).invite.post({ email: query })
      );
      setPending(false);
      if (!res?.response.ok) {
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
      void mutateInvites();
    },
    [organizationId, mutateInvites, query, send, t]
  );

  let body: ReactNode;
  if (error || !data) {
    body = (
      <QueryStatus
        error={error}
        failed="Could not load members."
        notFound="Organization not found."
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
        {invites?.length ? (
          <div className="flex flex-col gap-1">
            <h3 className="text-muted-foreground px-3 text-xs font-medium">
              {t("Pending invites")}
            </h3>
            <ul className="flex flex-col">
              {invites.map((invite) => (
                <li
                  className="hover:bg-muted flex items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm"
                  key={invite.id}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate">{invite.email}</span>
                    <span className="text-muted-foreground truncate text-xs">
                      {t("Invited by {name}", { name: invite.invitedByName })}
                      {" · "}
                      {new Date(invite.expiresAt) > new Date() ? (
                        t("expires {date}", {
                          date: new Date(invite.expiresAt).toLocaleDateString(
                            locale
                          ),
                        })
                      ) : (
                        <span className="text-destructive">
                          {t("expired, resend to renew")}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <ResendInviteButton
                      inviteId={invite.id}
                      onSent={refreshInvites}
                      organizationId={organizationId}
                    />
                    <RevokeInviteDialog
                      invite={invite}
                      onRevoked={refreshInvites}
                      organizationId={organizationId}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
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
                {member.role === "owner" ? null : (
                  <RemoveMemberDialog
                    member={member}
                    onRemoved={refresh}
                    organizationId={organizationId}
                  />
                )}
                <span className="text-muted-foreground text-xs">
                  {member.role}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return <div className="flex flex-col gap-4">{body}</div>;
}
