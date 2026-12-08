# Workspace

- **Route:** `/[workspaceId]`
- **Description:** shows the workspace title and the list of its teams, and lets the user create a new team. A "Settings" link opens the workspace settings in a modal dialog over the page (same URL, no route of its own). For now the only setting is the workspace title.
- **Files:**
  - [apps/web/app/[workspaceId]/page.tsx](../../apps/web/app/[workspaceId]/page.tsx): the route entry: page shell with the loading fallback
  - [apps/web/components/workspace-view.tsx](../../apps/web/components/workspace-view.tsx): loads the workspace and renders the title, the team list and the two buttons
  - [apps/web/components/workspace-settings-dialog.tsx](../../apps/web/components/workspace-settings-dialog.tsx): "Settings" link and the settings modal (title)
  - [apps/web/components/create-team-dialog.tsx](../../apps/web/components/create-team-dialog.tsx): "Create team" button and modal
  - [apps/web/components/page-status.tsx](../../apps/web/components/page-status.tsx): loading, error, not-found and empty-list messages
  - [apps/web/components/ui/dialog.tsx](../../apps/web/components/ui/dialog.tsx): modal primitives
  - [apps/web/components/ui/button.tsx](../../apps/web/components/ui/button.tsx): button primitive
  - [apps/web/lib/use-api.ts](../../apps/web/lib/use-api.ts): data loading hook, redirects to `/signin` on 401
  - [apps/web/lib/fetcher.ts](../../apps/web/lib/fetcher.ts): fetcher used by the hook
  - [apps/web/lib/api-error.ts](../../apps/web/lib/api-error.ts): error thrown by the fetcher
  - [apps/web/lib/api-types.ts](../../apps/web/lib/api-types.ts): `Workspace`, `WorkspaceWithTeams` and `Team` types
  - [apps/web/app/layout.tsx](../../apps/web/app/layout.tsx): root layout around every page
  - [apps/web/proxy.ts](../../apps/web/proxy.ts): redirects signed-out visitors to `/signin`
  - [apps/api/src/routes/workspace-routes.ts](../../apps/api/src/routes/workspace-routes.ts): API endpoints: `GET` and `PATCH /workspaces/:workspaceId`, `POST /workspaces/:workspaceId/teams`
