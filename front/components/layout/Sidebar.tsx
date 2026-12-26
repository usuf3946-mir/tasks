
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Activity,
  Settings,
  UserRound,
  Plus,
} from "lucide-react"

const navigation = [
  {
    title: "Workspace",
    items: [
      { name: "Overview", href: "/workspace", icon: LayoutDashboard },
      { name: "Projects", href: "/workspace/projects", icon: FolderKanban },
      { name: "Members", href: "/workspace/members", icon: Users },
      { name: "Activity", href: "/workspace/activity", icon: Activity },
    ],
  },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">T</div>
        <span>Taskman</span>
      </div>

      <div className="workspace-switcher">
        <div className="workspace-avatar">T</div>
        <div className="workspace-info">
          <strong>My Workspace</strong>
          <span>Free Plan</span>
        </div>
        <Settings size={16} />
      </div>

      <div className="sidebar-content">
        {navigation.map((group) => (
          <div key={group.title}>
            <div className="sidebar-label">{group.title}</div>

            {group.items.map((item) => {
              const Icon = item.icon
              const active =
                item.href === "/workspace"
                  ? pathname === item.href
                  : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`sidebar-link ${active ? "active" : ""}`}
                >
                  <Icon size={18} />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </div>

      <div className="sidebar-bottom">
        <Link href="/workspace/profile" className="sidebar-link">
          <UserRound size={18} />
          <span>Profile</span>
        </Link>

        <button
          className="sidebar-create"
          onClick={() => {
            window.dispatchEvent(new Event("taskman:create-project"))
          }}
        >
          <Plus size={18} />
          Create project
        </button>
      </div>
    </aside>
  )
}
