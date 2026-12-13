import { Suspense } from "react";
import { NewTeamForm } from "@/components/new-team-form";

/** Outside the `(app)` group, so there is no sidebar. */
export default function NewTeamPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="w-full max-w-sm">
        <Suspense>
          <NewTeamForm />
        </Suspense>
      </div>
    </div>
  );
}
