import { PageStatus } from "@/components/page-status";
import type { ApiError } from "@/lib/api-error";
import { useT } from "@/lib/i18n";

/** What a page shows while its `useApi` data is not there: `notFound` on 404, `failed` on another error, else loading. */
export function QueryStatus({
  error,
  notFound,
  failed,
}: {
  error: ApiError | undefined;
  notFound?: string;
  failed: string;
}) {
  const t = useT();
  let text = "Loading…";
  if (notFound && error?.status === 404) {
    text = notFound;
  } else if (error) {
    text = failed;
  }
  return <PageStatus>{t(text)}</PageStatus>;
}
