import { SettingsIndex } from "@/components/settings-index";

export default function WorkspaceSettingsPage({
  params,
}: PageProps<"/[workspaceId]/settings">) {
  return (
    <SettingsIndex
      base={params.then((p) => `/${p.workspaceId}`)}
      pages={[
        { path: "/settings/general", title: "General" },
        { path: "", title: "Teams" },
        { path: "/project", title: "Projects" },
        { path: "/settings/membership", title: "Members" },
        { path: "/settings/telegram", title: "Telegram" },
      ]}
    />
  );
}
