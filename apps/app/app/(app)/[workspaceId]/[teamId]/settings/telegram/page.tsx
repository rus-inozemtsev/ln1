import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { TelegramChatView } from "@/components/telegram-chat-view";
import { T } from "@/lib/i18n";

export default function TeamTelegramPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings/telegram">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <TelegramChatView params={params} />
      </Suspense>
    </main>
  );
}
