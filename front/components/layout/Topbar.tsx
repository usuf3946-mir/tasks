
"use client"

import { usePathname } from "next/navigation"
import { Search, Bell, Plus } from "lucide-react"

const pageNames: Record<string, string> = {
  "/workspace": "Overview",
  "/workspace/projects": "Projects",
  "/workspace/members": "Members",
  "/workspace/activity": "Activity",
  "/workspace/profile": "Profile",
}

export default function Topbar() {
  const pathname = usePathname()
  const title = pageNames[pathname] || "Workspace"

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="breadcrumb">Workspace</span>
        <span className="breadcrumb-separator">/</span>
        <strong>{title}</strong>
      </div>

      <div className="topbar-actions">
        <button className="icon-button">
          <Search size={18} />
        </button>

        <button className="icon-button">
          <Bell size={18} />
        </button>

        <button
          className="topbar-create"
          onClick={() => {
            window.dispatchEvent(new Event("taskman:create-issue"))
          }}
        >
          <Plus size={17} />
          New issue
        </button>
      </div>
    </header>
  )
}
