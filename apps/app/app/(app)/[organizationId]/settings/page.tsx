import { MembershipView } from "@/components/membership-view";
import { OrganizationGeneralView } from "@/components/organization-general-view";
import { SettingsIndex } from "@/components/settings-index";
import { TelegramChatView } from "@/components/telegram-chat-view";

export default async function OrganizationSettingsPage({
  params,
}: PageProps<"/[organizationId]/settings">) {
  const { organizationId } = await params;
  return (
    <SettingsIndex
      links={[
        { href: `/${organizationId}`, title: "Teams" },
        { href: `/${organizationId}/project`, title: "Projects" },
      ]}
      sections={[
        {
          id: "general",
          title: "General",
          content: <OrganizationGeneralView params={params} />,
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
