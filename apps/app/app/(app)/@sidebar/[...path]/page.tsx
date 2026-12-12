import { SWRConfig } from "swr"
import { AppSidebar } from "@/components/app-sidebar"
import { RequireWorkspace } from "@/components/require-workspace"
import { serverFetch } from "@/lib/server-fetch"

/**
 * The sidebar, as a slot so it gets the URL: in `(app)` the first segment is always the workspace.
 * Loads the sidebar's data on the server and hands it to SWR, so it streams in with the page.
 */
export default async function SidebarSlot({ params }: { params: Promise<{ path?: string[] }> }) {
  const workspaceId = (await params).path?.[0]
  const urls = [
    "/api/workspace",
    "/api/auth/get-session",
    ...(workspaceId ? [`/api/workspace/${workspaceId}`] : [])]
  const data = await Promise.all(urls.map((url) => serverFetch(url)))
  const fallback = Object.fromEntries(
    urls.flatMap((url, i) => (data[i] === undefined ? [] : [[url, data[i]]]))
  )

  return (
    <SWRConfig value={{ fallback }}>
      <RequireWorkspace />
      <AppSidebar />
    </SWRConfig>
  )
}
