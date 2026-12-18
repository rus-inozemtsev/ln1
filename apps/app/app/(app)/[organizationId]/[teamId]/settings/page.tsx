import { SettingsIndex } from "@/components/settings-index";
import { StatusView } from "@/components/status-view";
import { TeamGeneralView } from "@/components/team-general-view";
import { TelegramChatView } from "@/components/telegram-chat-view";

export default function TeamSettingsPage({
  params,
}: PageProps<"/[organizationId]/[teamId]/settings">) {
  return (
    <SettingsIndex
      sections={[
        {
          id: "general",
          title: "General",
          content: <TeamGeneralView params={params} />,
        },
        {
          id: "statuses",
          title: "Statuses",
          content: <StatusView params={params} />,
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
