"use client"

import { useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Activity,
  Search,
  RefreshCw,
  FolderKanban,
  CirclePlus,
  Pencil,
  MessageSquare,
  Clock,
} from "lucide-react"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/useAuthStore"

type WorkspaceItem = {
  id: string
  name: string
  slug: string
}

type Project = {
  id: string
  name: string
  identifier: string
}

type Issue = {
  id: string
  title: string
  sequence_id: number
}

type ActivityItem = {
  id?: string
  action?: string
  event_type?: string
  type?: string
  description?: string
  message?: string
  action_label?: string
  field?: string
  old_value?: string | null
  new_value?: string | null
  created_at?: string
  actor_name?: string
  actor?: {
    display_name?: string
    name?: string
    email?: string
  }
  user?: {
    display_name?: string
    name?: string
    email?: string
  }
  [key: string]: unknown
}

type ActivityRecord = {
  event: ActivityItem
  issue: Issue
  project: Project
}

function getArray(data: any): any[] {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.activities)) return data.activities
  if (Array.isArray(data?.results)) return data.results
  return []
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (error as {
      response?: {
        data?: {
          message?: string
          detail?: string
          error?: string
        }
      }
    }).response

    return (
      response?.data?.message ??
      response?.data?.detail ??
      response?.data?.error ??
      "Something went wrong."
    )
  }

  if (error instanceof Error) return error.message

  return "Something went wrong."
}

function getActor(event: ActivityItem) {
  return (
    event.actor?.display_name ??
    event.actor?.name ??
    event.user?.display_name ??
    event.user?.name ??
    event.actor_name ??
    event.actor?.email ??
    event.user?.email ??
    "Someone"
  )
}

function getAction(event: ActivityItem) {
  if (event.description) return event.description
  if (event.message) return event.message
  if (event.action_label) return event.action_label

  const action =
    event.action ??
    event.event_type ??
    event.type ??
    "updated"

  return String(action)
    .replaceAll("_", " ")
    .replaceAll(".", " ")
}

function getDate(value?: string) {
  if (!value) return "Date unavailable"

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable"
  }

  return date.toLocaleString()
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export default function ActivityPage() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)

  const [authChecked, setAuthChecked] = useState(false)
  const [activeWorkspace, setActiveWorkspace] = useState("")
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      const token = localStorage.getItem("access_token")

      if (!token) {
        setAuthChecked(true)
        return
      }

      try {
        const { data } = await api.get("/auth/me")
        const currentUser = data.user ?? data

        if (!cancelled) {
          setUser({
            ...currentUser,
            display_name:
              currentUser.display_name ??
              currentUser.name ??
              currentUser.email,
          })
        }
      } catch {
        if (!cancelled) {
          logout()
        }
      } finally {
        if (!cancelled) {
          setAuthChecked(true)
        }
      }
    }

    restoreSession()

    return () => {
      cancelled = true
    }
  }, [setUser, logout])

  const workspacesQuery = useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const { data } = await api.get("/workspaces")
      return getArray(data) as WorkspaceItem[]
    },
    enabled: !!user,
  })

  const workspaces = workspacesQuery.data ?? []

  const currentWorkspace =
    workspaces.find((workspace) => workspace.slug === activeWorkspace) ??
    workspaces[0]

  useEffect(() => {
    if (
      currentWorkspace &&
      currentWorkspace.slug !== activeWorkspace
    ) {
      setActiveWorkspace(currentWorkspace.slug)
    }
  }, [currentWorkspace, activeWorkspace])

  const activityQuery = useQuery({
    queryKey: ["workspace-activity", currentWorkspace?.slug],

    enabled: !!currentWorkspace,

    queryFn: async (): Promise<ActivityRecord[]> => {
      const projectsResponse = await api.get(
        `/workspaces/${currentWorkspace!.slug}/projects`
      )

      const projects = getArray(projectsResponse.data) as Project[]

      const projectResults = await Promise.all(
        projects.map(async (project) => {
          const issuesResponse = await api.get(
            `/workspaces/${currentWorkspace!.slug}/projects/${project.id}/issues?limit=30&sort_by=created_at&order=desc`
          )

          const issues = getArray(issuesResponse.data) as Issue[]

          return {
            project,
            issues,
          }
        })
      )

      const requests = projectResults.flatMap(({ project, issues }) =>
        issues.map(async (issue) => {
          const response = await api.get(
            `/workspaces/${currentWorkspace!.slug}/projects/${project.id}/issues/${issue.id}/activity/?limit=50`
          )

          const events = getArray(response.data) as ActivityItem[]

          return events.map((event) => ({
            event,
            issue,
            project,
          }))
        })
      )

      const results = await Promise.all(requests)

      return results
        .flat()
        .sort((a, b) => {
          const dateA = new Date(
            a.event.created_at ?? 0
          ).getTime()

          const dateB = new Date(
            b.event.created_at ?? 0
          ).getTime()

          return dateB - dateA
        })
    },
  })

  const activities = activityQuery.data ?? []

  const filteredActivities = useMemo(() => {
    return activities.filter(({ event, issue, project }) => {
      const text = [
        getActor(event),
        getAction(event),
        issue.title,
        project.name,
        project.identifier,
      ]
        .join(" ")
        .toLowerCase()

      const matchesSearch = text.includes(search.toLowerCase())

      const action = String(
        event.action ?? event.event_type ?? event.type ?? ""
      ).toLowerCase()

      const matchesFilter =
        filter === "all" ||
        (filter === "created" && action.includes("creat")) ||
        (filter === "updated" && action.includes("updat")) ||
        (filter === "deleted" && action.includes("delet"))

      return matchesSearch && matchesFilter
    })
  }, [activities, search, filter])

  if (!authChecked) {
    return (
      <div className="activity-page">
        Loading your account...
      </div>
    )
  }

  if (!user) {
    return (
      <div className="activity-page">
        <h1>Sign in required</h1>
        <p>Please sign in to view workspace activity.</p>
      </div>
    )
  }

  return (
    <div className="activity-page">
      <div className="activity-heading">
        <div>
          <div className="activity-eyebrow">
            <Activity size={15} />
            WORKSPACE
          </div>

          <h1>Activity</h1>

          <p>
            Follow what's happening across your projects.
          </p>
        </div>

        <button
          className="activity-refresh"
          onClick={() => activityQuery.refetch()}
          disabled={activityQuery.isFetching}
        >
          <RefreshCw
            size={15}
            className={activityQuery.isFetching ? "activity-spinning" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="activity-toolbar">
        <div className="activity-search">
          <Search size={16} />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search activity..."
          />
        </div>

        <select
          value={currentWorkspace?.slug ?? ""}
          onChange={(event) => setActiveWorkspace(event.target.value)}
        >
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.slug}>
              {workspace.name}
            </option>
          ))}
        </select>
      </div>

      <div className="activity-filters">
        {[
          { value: "all", label: "All activity" },
          { value: "created", label: "Created" },
          { value: "updated", label: "Updated" },
          { value: "deleted", label: "Deleted" },
        ].map((item) => (
          <button
            key={item.value}
            className={
              filter === item.value
                ? "activity-filter active"
                : "activity-filter"
            }
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {workspacesQuery.isLoading ? (
        <div className="activity-empty">
          Loading workspaces...
        </div>
      ) : workspacesQuery.isError ? (
        <div className="activity-empty">
          <h3>Could not load workspaces</h3>
          <p>{getErrorMessage(workspacesQuery.error)}</p>
          <button
            className="activity-refresh"
            onClick={() => workspacesQuery.refetch()}
          >
            Try again
          </button>
        </div>
      ) : !workspaces.length ? (
        <div className="activity-empty">
          <FolderKanban size={30} />
          <h3>No workspace found</h3>
          <p>Create a workspace to start tracking activity.</p>
        </div>
      ) : activityQuery.isLoading ? (
        <div className="activity-empty">
          Loading activity...
        </div>
      ) : activityQuery.isError ? (
        <div className="activity-empty">
          <h3>Could not load activity</h3>
          <p>{getErrorMessage(activityQuery.error)}</p>
          <button
            className="activity-refresh"
            onClick={() => activityQuery.refetch()}
          >
            Try again
          </button>
        </div>
      ) : filteredActivities.length === 0 ? (
        <div className="activity-empty">
          <Activity size={32} />

          <h3>
            {search || filter !== "all"
              ? "No matching activity"
              : "No activity yet"}
          </h3>

          <p>
            {search || filter !== "all"
              ? "Try changing your search or filter."
              : "Actions on your issues will appear here."}
          </p>
        </div>
      ) : (
        <div className="activity-list">
          {filteredActivities.map(
            ({ event, issue, project }, index) => {
              const actor = getActor(event)
              const action = getAction(event)

              return (
                <article
                  className="activity-item"
                  key={
                    event.id ??
                    `${issue.id}-${event.created_at}-${index}`
                  }
                >
                  <div className="activity-avatar">
                    {getInitials(actor)}
                  </div>

                  <div className="activity-content">
                    <div className="activity-event-line">
                      <strong>{actor}</strong>
                      <span>{action}</span>
                    </div>

                    <div className="activity-issue">
                      <span className="activity-project">
                        {project.identifier}
                      </span>

                      <span>{issue.title}</span>
                    </div>

                    {event.field && (
                      <div className="activity-change">
                        {event.field}

                        {event.old_value != null && (
                          <span>{String(event.old_value)}</span>
                        )}

                        {event.new_value != null && (
                          <span>{String(event.new_value)}</span>
                        )}
                      </div>
                    )}

                    <div className="activity-meta">
                      <FolderKanban size={13} />
                      {project.name}

                      <span>·</span>

                      <Clock size={13} />
                      {getDate(event.created_at)}
                    </div>
                  </div>
                </article>
              )
            }
          )}
        </div>
      )}

      <div className="activity-footer">
        Showing {filteredActivities.length} of {activities.length} events
      </div>
    </div>
  )
}