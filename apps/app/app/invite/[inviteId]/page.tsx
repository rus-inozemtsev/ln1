import { Suspense } from "react";
import { InviteView } from "@/components/invite-view";

/** Outside the `(app)` group, so a user without an organization is not sent to create one. */
export default function InvitePage({
  params,
}: PageProps<"/invite/[inviteId]">) {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        {/* InviteView reads the search params. */}
        <Suspense>
          <InviteView params={params} />
        </Suspense>
      </div>
    </div>
  );
}
