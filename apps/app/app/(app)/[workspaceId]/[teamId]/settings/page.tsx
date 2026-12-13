import { SettingsIndex } from "@/components/settings-index";

export default function TeamSettingsPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings">) {
  return (
    <SettingsIndex
      base={params.then((p) => `/${p.workspaceId}/${p.teamId}/settings`)}
      pages={[
        { path: "/general", title: "General" },
        { path: "/status", title: "Statuses" },
        { path: "/telegram", title: "Telegram" },
      ]}
    />
  );
}
