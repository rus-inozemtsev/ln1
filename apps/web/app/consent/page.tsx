import { Suspense } from "react";
import { ConsentForm } from "@/components/consent-form";

export default function ConsentPage() {
  return (
    <Suspense>
      <ConsentForm />
    </Suspense>
  );
}
