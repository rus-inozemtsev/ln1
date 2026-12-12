"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import type { Workspace } from "@/lib/api-types"
import { useApi } from "@/lib/use-api"

/** Sends a user who is not a member of any workspace to `/workspace/new`. Used on every page with the sidebar. */
export function RequireWorkspace() {
  const router = useRouter()
  const { data } = useApi<Workspace[]>("/api/workspace")
  const empty = data?.length === 0

  useEffect(() => {
    if (empty) router.replace("/workspace/new")
  }, [empty, router])

  return null
}
