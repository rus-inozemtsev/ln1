import { Suspense } from "react";
import { CreateForm } from "@/components/create-form";

/** Outside the `(app)` group, so there is no sidebar. */
export default function NewTeamPage() {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <Suspense>
          <CreateForm kind="team" />
        </Suspense>
      </div>
    </div>
  );
}
