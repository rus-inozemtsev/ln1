import { InviteView } from "@/components/invite-view";

/** Outside the `(app)` group, so a user without a workspace is not sent to create one. */
export default function InvitePage({
  params,
}: PageProps<"/invite/[inviteId]">) {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <InviteView params={params} />
      </div>
    </div>
  );
}
