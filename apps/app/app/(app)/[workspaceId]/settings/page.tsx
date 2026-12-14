import { MembershipView } from "@/components/membership-view";
import { SettingsIndex } from "@/components/settings-index";
import { TelegramChatView } from "@/components/telegram-chat-view";
import { WorkspaceGeneralView } from "@/components/workspace-general-view";

export default async function WorkspaceSettingsPage({
  params,
}: PageProps<"/[workspaceId]/settings">) {
  const { workspaceId } = await params;
  return (
    <SettingsIndex
      links={[
        { href: `/${workspaceId}`, title: "Teams" },
        { href: `/${workspaceId}/project`, title: "Projects" },
      ]}
      sections={[
        {
          id: "general",
          title: "General",
          content: <WorkspaceGeneralView params={params} />,
        },
        {
          id: "members",
          title: "Members",
          content: <MembershipView params={params} />,
        },
        {
          id: "telegram",
          title: "Telegram",
          content: <TelegramChatView params={params} />,
        },
      ]}
    />
  );
}
