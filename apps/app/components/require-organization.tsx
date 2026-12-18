"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { mutate } from "swr";
import type { Organization, OrganizationWithTeams } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const LAST_ORGANIZATION = "last-organization";

/**
 * Used on every page with the sidebar. A user without an organization joins the one of their newest
 * invite, else is sent to `/organization/new`;
 * an organization without a team goes to `/[organizationId]/team/new`. Remembers the open organization,
 * and from `/` opens the last one used, else the first created.
 */
export function RequireOrganization() {
  const router = useRouter();
  const send = useSend();
  const { organizationId } = useParams<{ organizationId?: string }>();
  const { data: organizations } = useApi<Organization[]>("/api/organization");
  const { data: organization } = useApi<OrganizationWithTeams>(
    organizationId ? `/api/organization/${organizationId}` : null
  );
  const noOrganization = organizations?.length === 0;
  const noTeam = organization?.teams.length === 0;
  const { data: invites } = useApi<{ id: string; organizationId: string }[]>(
    noOrganization ? "/api/invite" : null
  );
  const invite = invites?.[0];

  useEffect(() => {
    if (invite) {
      void send("POST", `/api/invite/${invite.id}/accept`).then(async () => {
        await mutate("/api/organization");
        router.replace(`/${invite.organizationId}`);
      });
    } else if (noOrganization && invites) {
      router.replace("/organization/new");
    } else if (noTeam) {
      router.replace(`/${organizationId}/team/new`);
    }
  }, [invite, invites, noOrganization, noTeam, organizationId, router, send]);

  useEffect(() => {
    if (organization) {
      localStorage.setItem(LAST_ORGANIZATION, organization.id);
    }
  }, [organization]);

  useEffect(() => {
    if (organizationId || !organizations?.length) {
      return;
    }
    // The API lists organizations oldest first; the saved one may be gone (left or deleted).
    const last = organizations.find(
      (w) => w.id === localStorage.getItem(LAST_ORGANIZATION)
    );
    router.replace(`/${(last ?? organizations[0]).id}`);
  }, [organizationId, organizations, router]);

  return null;
}
