
"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import axios from "axios"
import {
  Activity,
  Bell,
  ChevronDown,
  CircleHelp,
  FolderKanban,
  LayoutGrid,
  List,
  LogOut,
  Plus,
  Search,
  Settings2,
  Users,
  X,
} from "lucide-react"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/useAuthStore"
import { useI18n } from "@/lib/i18n"

type WorkspaceItem = {
  id: string
  name: string
  slug: string
}

type Project = {
  id: string
  name: string
  identifier: string
  description?: string | null
}

type State = {
  id: string
  name: string
  group: string
  color: string
}

type Issue = {
  id: string
  sequence_id: number
  title: string
  description?: string | null
  state_id: string
  priority: string
  due_date?: string | null
  labels?: { label?: { name: string } }[]
  assignees?: { user?: { display_name: string } }[]
}

type ApiUser = {
  id: string
  email: string
  name?: string
  display_name?: string
  avatar_url?: string | null
}

type ApiError = {
  message?: string
  error?: string
  detail?: string
  code?: string
}

const priorities = ["none", "low", "medium", "high", "urgent"]

const authSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
  display_name: z.string().optional(),
})

type AuthValues = z.infer<typeof authSchema>

const stateColor: Record<string, string> = {
  backlog: "#9297a2",
  unstarted: "#9297a2",
  started: "#6c8de9",
  completed: "#50b68a",
  cancelled: "#e36b70",
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data

    if (typeof data?.message === "string") return data.message
    if (typeof data?.error === "string") return data.error
    if (typeof data?.detail === "string") return data.detail

    if (Array.isArray(data?.message)) {
      return data.message.join(", ")
    }

    if (error.response?.status === 400) {
      return "Invalid request. Check the entered information."
    }

    if (error.response?.status === 401) {
      return "Invalid email or password."
    }

    if (error.response?.status === 409) {
      return "An account with this email may already exist."
    }

    if (!error.response) {
      return "Cannot connect to the backend. Check that the server is running."
    }
  }

  if (error instanceof Error) return error.message

  return "Something went wrong. Please try again."
}

function normalizeUser(user: ApiUser) {
  return {
    ...user,
    display_name: user.display_name ?? user.name ?? user.email,
  }
}

export default function Workspace() {
  const queryClient = useQueryClient()

  const { locale, setLocale, t } = useI18n()

  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)

  const [authMode, setAuthMode] = useState<"login" | "register">("login")
  const [authError, setAuthError] = useState("")
  const [authBusy, setAuthBusy] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)

  const authForm = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: "",
      password: "",
      display_name: "",
    },
  })

  const [workspaceName, setWorkspaceName] = useState("")
  const [projectName, setProjectName] = useState("")
  const [projectIdentifier, setProjectIdentifier] = useState("")

  const [showSetup, setShowSetup] = useState(false)
  const [showIssue, setShowIssue] = useState(false)

  const [search, setSearch] = useState("")
  const [view, setView] = useState<"Board" | "List">("Board")

  const [issueTitle, setIssueTitle] = useState("")
  const [issueDescription, setIssueDescription] = useState("")
  const [issuePriority, setIssuePriority] = useState("medium")
  const [issueState, setIssueState] = useState("")

  const [activeWorkspace, setActiveWorkspace] = useState("")
  const [activeProject, setActiveProject] = useState("")
  const [profileOpen, setProfileOpen] = useState(false)

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await api.get("/auth/me")
      return normalizeUser(data.user ?? data)
    },
    enabled: false,
    retry: false,
  })

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      const token = localStorage.getItem("access_token")

      if (!token) {
        if (!cancelled) setAuthChecked(true)
        return
      }

      try {
        const { data } = await api.get("/auth/me")

        if (!cancelled) {
          setUser(normalizeUser(data.user ?? data))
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
      return Array.isArray(data) ? data : data.data ?? []
    },
    enabled: !!user,
  })

  const workspaces: WorkspaceItem[] = workspacesQuery.data ?? []

  const currentWorkspace =
    workspaces.find((w) => w.slug === activeWorkspace) ?? workspaces[0]

  useEffect(() => {
    if (currentWorkspace && currentWorkspace.slug !== activeWorkspace) {
      setActiveWorkspace(currentWorkspace.slug)
      setActiveProject("")
    }
  }, [currentWorkspace, activeWorkspace])

  const projectsQuery = useQuery({
    queryKey: ["projects", currentWorkspace?.slug],
    queryFn: async () => {
      const { data } = await api.get(
        `/workspaces/${currentWorkspace!.slug}/projects`
      )

      return Array.isArray(data) ? data : data.data ?? []
    },
    enabled: !!currentWorkspace,
  })

  const projects: Project[] = projectsQuery.data ?? []

  const currentProject =
    projects.find((p) => p.id === activeProject) ?? projects[0]

  useEffect(() => {
    if (currentProject && currentProject.id !== activeProject) {
      setActiveProject(currentProject.id)
    }
  }, [currentProject, activeProject])

  const prefix =
    currentWorkspace && currentProject
      ? `/workspaces/${currentWorkspace.slug}/projects/${currentProject.id}`
      : ""

  const statesQuery = useQuery({
    queryKey: ["states", prefix],
    queryFn: async () => {
      const { data } = await api.get(`${prefix}/states`)
      return Array.isArray(data) ? data : data.data ?? []
    },
    enabled: !!prefix,
  })

  const states: State[] = statesQuery.data ?? []

  useEffect(() => {
    if (
      states.length &&
      !states.some((state) => state.id === issueState)
    ) {
      setIssueState(
        states.find((s) => s.group === "unstarted")?.id ?? states[0].id
      )
    }
  }, [states, issueState])

  const issuesQuery = useQuery({
    queryKey: ["issues", prefix],
    queryFn: async () => {
      const { data } = await api.get(`${prefix}/issues?limit=100&sort_by=created_at&order=desc`)
      return Array.isArray(data) ? data : data.data ?? []
    },
    enabled: !!prefix,
  })

  const issues: Issue[] = issuesQuery.data ?? []

  const filteredIssues = useMemo(
    () =>
      issues.filter((i) =>
        `${i.title} ${currentProject?.identifier}-${i.sequence_id}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [issues, search, currentProject]
  )

  async function authenticate(values: AuthValues) {
    setAuthError("")
    setAuthBusy(true)

    try {
      const isRegister = authMode === "register"

      const endpoint = isRegister
        ? "/auth/register"
        : "/auth/login"

      if (isRegister) {
        const displayName = values.display_name?.trim()

        if (!displayName) {
          setAuthError("Full name is required.")
          return
        }

        if (values.password.length < 8) {
          setAuthError("Password must be at least 8 characters.")
          return
        }
      }

      const body = isRegister
        ? {
            email: values.email.trim().toLowerCase(),
            password: values.password,
            display_name: values.display_name!.trim(),
          }
        : {
            email: values.email.trim().toLowerCase(),
            password: values.password,
          }

      const { data } = await api.post(endpoint, body)

      const accessToken = data.access_token ?? data.accessToken
      const refreshToken = data.refresh_token ?? data.refreshToken
      const responseUser = data.user

      if (!accessToken || !responseUser) {
        throw new Error("The server returned an unexpected authentication response.")
      }

      localStorage.setItem("access_token", accessToken)

      if (refreshToken) {
        localStorage.setItem("refresh_token", refreshToken)
      }

      setUser(normalizeUser(responseUser))

      await queryClient.invalidateQueries()
      authForm.reset()
    } catch (error: unknown) {
      setAuthError(getErrorMessage(error))
    } finally {
      setAuthBusy(false)
    }
  }

  async function createWorkspace(event: FormEvent) {
    event.preventDefault()

    const name = workspaceName.trim()

    if (!name) return

    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")

    if (!slug) {
      alert("Workspace name must contain English letters or numbers.")
      return
    }

    try {
      const { data } = await api.post("/workspaces", {
        name,
        slug,
      })

      await queryClient.invalidateQueries({
        queryKey: ["workspaces"],
      })

      setActiveWorkspace(data.slug ?? slug)
      setActiveProject("")
      setShowSetup(false)
      setWorkspaceName("")
    } catch (error: unknown) {
      alert(getErrorMessage(error))
    }
  }

  async function createProject(event: FormEvent) {
    event.preventDefault()

    if (!currentWorkspace) return

    const name = projectName.trim()
    const identifier = projectIdentifier.trim().toUpperCase()

    if (!name || !identifier) return

    try {
      const { data } = await api.post(
        `/workspaces/${currentWorkspace.slug}/projects`,
        {
          name,
          identifier,
        }
      )

      await queryClient.invalidateQueries({
        queryKey: ["projects", currentWorkspace.slug],
      })

      setActiveProject(data.id ?? "")
      setShowSetup(false)
      setProjectName("")
      setProjectIdentifier("")
    } catch (error: unknown) {
      alert(getErrorMessage(error))
    }
  }

  async function createIssue(event: FormEvent) {
    event.preventDefault()

    if (!prefix || !issueState || !issueTitle.trim()) return

    try {
      await api.post(`${prefix}/issues`, {
        title: issueTitle.trim(),
        description: issueDescription.trim(),
        state_id: issueState,
        priority: issuePriority,
      })

      await queryClient.invalidateQueries({
        queryKey: ["issues", prefix],
      })

      setShowIssue(false)
      setIssueTitle("")
      setIssueDescription("")
    } catch (error: unknown) {
      alert(getErrorMessage(error))
    }
  }

  async function changeState(issue: Issue, stateId: string) {
    try {
      await api.patch(`${prefix}/issues/${issue.id}`, {
        state_id: stateId,
      })

      await queryClient.invalidateQueries({
        queryKey: ["issues", prefix],
      })
    } catch (error: unknown) {
      alert(getErrorMessage(error))
    }
  }

  async function deleteIssue(issue: Issue) {
    if (!confirm(`Delete "${issue.title}"?`)) return

    try {
      await api.delete(`${prefix}/issues/${issue.id}`)

      await queryClient.invalidateQueries({
        queryKey: ["issues", prefix],
      })
    } catch (error: unknown) {
      alert(getErrorMessage(error))
    }
  }

  const displayName =
    typeof user?.display_name === "string"
      ? user.display_name
      : user?.email ?? "User"

  if (!authChecked && !user) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="brand-row auth-brand">
            <div className="brand-mark">t</div>
            <span>taskman</span>
          </div>
          <p className="auth-kicker">YOUR TEAM WORKSPACE</p>
          <h1>Loading your workspace...</h1>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="auth-screen">
        <form
          className="auth-card"
          onSubmit={authForm.handleSubmit(authenticate)}
        >
          <div className="brand-row auth-brand">
            <div className="brand-mark">t</div>
            <span>taskman</span>
          </div>

          <p className="auth-kicker">YOUR TEAM WORKSPACE</p>

          <h1>
            {authMode === "login"
              ? "Welcome back"
              : "Create your account"}
          </h1>

          <p className="auth-subtitle">
            {authMode === "login"
              ? "Sign in to continue to your workspace."
              : "Start planning and tracking work with your team."}
          </p>

          {authMode === "register" && (
            <label className="field-label">
              Full name
              <input
                required
                {...authForm.register("display_name")}
                placeholder="Your name"
              />
            </label>
          )}

          <label className="field-label">
            Email
            <input
              required
              type="email"
              {...authForm.register("email")}
              placeholder="you@example.com"
            />
          </label>

          <label className="field-label">
            Password
            <input
              required
              minLength={authMode === "register" ? 8 : 1}
              type="password"
              {...authForm.register("password")}
              placeholder="••••••••"
            />
          </label>

          {authError && (
            <p className="form-error">{authError}</p>
          )}

          <button
            type="submit"
            className="dark-button auth-submit"
            disabled={authBusy}
          >
            {authBusy
              ? "Please wait..."
              : authMode === "login"
                ? "Sign in"
                : "Create account"}
          </button>

          <p className="auth-switch">
            {authMode === "login"
              ? "New to Taskman?"
              : "Already have an account?"}{" "}

            <button
              type="button"
              onClick={() => {
                setAuthMode(
                  authMode === "login" ? "register" : "login"
                )
                setAuthError("")
                authForm.clearErrors()
              }}
            >
              {authMode === "login"
                ? "Create account"
                : "Sign in"}
            </button>
          </p>

          <small className="auth-api-note">
            API:{" "}
            {process.env.NEXT_PUBLIC_API_URL ||
              "http://localhost:4000/api/v1"}
          </small>
        </form>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark">t</div>
          <span>taskman</span>
        </div>

        <button
          className="workspace-switch"
          onClick={() => setShowSetup(true)}
        >
          <span className="workspace-avatar">
            {currentWorkspace?.name?.[0] ?? "T"}
          </span>

          <span className="workspace-copy">
            <b>{currentWorkspace?.name ?? "Choose workspace"}</b>
            <small>Workspace</small>
          </span>

          <ChevronDown size={15} />
        </button>

        <div className="side-section">
          <div className="section-label">WORKSPACE</div>

          <button className="side-link">
            <Activity size={17} /> Activity
          </button>

          <button className="side-link">
            <FolderKanban size={17} /> {t("projects")}
          </button>

          <button className="side-link">
            <Users size={17} /> Members
          </button>
        </div>

        <div className="side-section project-section">
          <div className="section-heading">
            <span className="section-label">YOUR PROJECTS</span>

            <button
              className="tiny-icon"
              onClick={() => setShowSetup(true)}
            >
              <Plus size={15} />
            </button>
          </div>

          {projects.map((project) => (
            <button
              key={project.id}
              className={`project-link ${
                currentProject?.id === project.id ? "active" : ""
              }`}
              onClick={() => setActiveProject(project.id)}
            >
              <span className="project-dot purple" />
              {project.name}
            </button>
          ))}

          {!projects.length && (
            <p className="sidebar-empty">No projects yet</p>
          )}
        </div>

        <div className="sidebar-bottom">
          <button className="side-link">
            <Settings2 size={17} /> Settings
          </button>

          <button className="side-link">
            <CircleHelp size={17} /> Help & support
          </button>

          <div className="profile-row">
            <div className="profile-avatar">
              {displayName
                .split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>

            <div className="profile-copy">
              <b>{displayName}</b>
              <small>{user.email}</small>
            </div>

            <button
              className="tiny-icon"
              onClick={() => setProfileOpen(!profileOpen)}
            >
              <LogOut size={15} />
            </button>
          </div>

          {profileOpen && (
            <button
              className="logout-button"
              onClick={() => {
                logout()
                queryClient.clear()
                setProfileOpen(false)
              }}
            >
              <LogOut size={14} /> {t("logout")}
            </button>
          )}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>{currentWorkspace?.name ?? "Workspace"}</span>
            <span className="crumb-slash">/</span>
            <b>{currentProject?.name ?? "No project selected"}</b>
          </div>

          <div className="top-actions">
            <label className="search-trigger">
              <Search size={15} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search issues..."
              />
            </label>

            <button className="icon-button">
              <Bell size={17} />
            </button>

            <button
              className="language-toggle"
              onClick={() =>
                setLocale(locale === "en" ? "ru" : "en")
              }
              title="Change language"
            >
              {locale.toUpperCase()}
            </button>

            <button
              className="profile-avatar small"
              onClick={() => setProfileOpen(!profileOpen)}
            >
              {displayName.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>

        <div className="page-content">
          <div className="page-title-row">
            <div>
              <div className="eyebrow">
                <span className="project-dot purple" /> PROJECT
              </div>

              <h1>{currentProject?.name ?? "Your workspace"}</h1>

              <p className="page-description">
                Plan, track and ship work with your team.
              </p>
            </div>

            <div className="title-actions">
              <button
                className="outline-button"
                onClick={() => setShowSetup(true)}
              >
                <Plus size={15} /> New project
              </button>

              <button
                className="dark-button"
                onClick={() => setShowIssue(true)}
                disabled={!currentProject}
              >
                <Plus size={16} /> {t("addIssue")}
              </button>
            </div>
          </div>

          <div className="project-tabs">
            <button
              className={
                view === "Board" ? "tab active-tab" : "tab"
              }
              onClick={() => setView("Board")}
            >
              <LayoutGrid size={15} /> Board
            </button>

            <button
              className={
                view === "List" ? "tab active-tab" : "tab"
              }
              onClick={() => setView("List")}
            >
              <List size={15} /> List
            </button>

            <button className="tab">
              <Activity size={15} /> Activity
            </button>
          </div>

          {workspacesQuery.isError ? (
            <div className="empty-activity">
              <h3>Could not load workspaces</h3>
              <p>{getErrorMessage(workspacesQuery.error)}</p>
              <button
                className="dark-button"
                onClick={() => workspacesQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : !workspaces.length && !workspacesQuery.isLoading ? (
            <div className="empty-activity">
              <h3>Create your first workspace</h3>
              <p>
                Your account is ready. Create a workspace to start.
              </p>
              <button
                className="dark-button"
                onClick={() => setShowSetup(true)}
              >
                <Plus size={15} /> Create workspace
              </button>
            </div>
          ) : projectsQuery.isError ? (
            <div className="empty-activity">
              <h3>Could not load projects</h3>
              <p>{getErrorMessage(projectsQuery.error)}</p>
              <button
                className="dark-button"
                onClick={() => projectsQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : !projects.length && !projectsQuery.isLoading ? (
            <div className="empty-activity">
              <h3>Create your first project</h3>
              <p>
                Projects contain the issues your team works on.
              </p>
              <button
                className="dark-button"
                onClick={() => setShowSetup(true)}
              >
                <Plus size={15} /> Create project
              </button>
            </div>
          ) : issuesQuery.isError ? (
            <div className="empty-activity">
              <h3>Could not load issues</h3>
              <p>{getErrorMessage(issuesQuery.error)}</p>
              <button
                className="dark-button"
                onClick={() => issuesQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : issuesQuery.isLoading ? (
            <div className="empty-activity">
              Loading issues…
            </div>
          ) : view === "Board" ? (
            <div
              className="board-grid"
              style={{
                gridTemplateColumns: `repeat(${Math.max(
                  states.length,
                  1
                )}, minmax(190px, 1fr))`,
              }}
            >
              {states.map((state) => {
                const rows = filteredIssues.filter(
                  (i) => i.state_id === state.id
                )

                return (
                  <section
                    className="board-column"
                    key={state.id}
                  >
                    <div className="column-heading">
                      <div
                        className="status-mark"
                        style={{
                          background:
                            state.color || stateColor[state.group] || "#9297a2",
                        }}
                      />

                      <h2>{state.name}</h2>

                      <span className="task-count">
                        {rows.length}
                      </span>

                      <button
                        className="tiny-icon"
                        onClick={() => {
                          setIssueState(state.id)
                          setShowIssue(true)
                        }}
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    <div className="task-list">
                      {rows.map((issue) => (
                        <article
                          className="task-card"
                          key={issue.id}
                        >
                          <div className="task-card-top">
                            <span className="task-code">
                              {currentProject?.identifier}-
                              {issue.sequence_id}
                            </span>

                            <button
                              className="tiny-icon"
                              title="Delete issue"
                              onClick={() => deleteIssue(issue)}
                            >
                              <X size={14} />
                            </button>
                          </div>

                          <h3>{issue.title}</h3>

                          {issue.description && (
                            <p className="issue-description">
                              {issue.description}
                            </p>
                          )}

                          <div className="task-card-footer">
                            <span
                              className={`priority ${issue.priority}`}
                            >
                              <span /> {issue.priority}
                            </span>

                            <div
                              className="move-row"
                              style={{ display: "flex" }}
                            >
                              <select
                                value={issue.state_id}
                                onChange={(e) =>
                                  changeState(issue, e.target.value)
                                }
                              >
                                {states.map((s) => (
                                  <option
                                    key={s.id}
                                    value={s.id}
                                  >
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>

                    <button
                      className="add-task-inline"
                      onClick={() => {
                        setIssueState(state.id)
                        setShowIssue(true)
                      }}
                    >
                      <Plus size={15} /> Add issue
                    </button>
                  </section>
                )
              })}
            </div>
          ) : (
            <div className="list-view">
              <div className="list-header">
                <span>Issue</span>
                <span>Status</span>
                <span>Priority</span>
                <span>Identifier</span>
              </div>

              {filteredIssues.map((issue) => (
                <div className="list-row" key={issue.id}>
                  <b>{issue.title}</b>
                  <span>
                    {states.find(
                      (s) => s.id === issue.state_id
                    )?.name ?? "—"}
                  </span>
                  <span>{issue.priority}</span>
                  <span>
                    {currentProject?.identifier}-{issue.sequence_id}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="board-footer">
            <span>Showing {filteredIssues.length} issues</span>
            <span>
              {currentProject ? currentProject.identifier : ""}
            </span>
          </div>
        </div>
      </main>

      {showIssue && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setShowIssue(false)}
        >
          <form
            className="issue-modal"
            onSubmit={createIssue}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">NEW ISSUE</span>
                <h2>Create an issue</h2>
              </div>

              <button
                type="button"
                className="tiny-icon"
                onClick={() => setShowIssue(false)}
              >
                <X size={18} />
              </button>
            </div>

            <label className="field-label">
              Title
              <input
                required
                autoFocus
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                placeholder="What needs to be done?"
              />
            </label>

            <label className="field-label">
              Description
              <textarea
                rows={4}
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="Add more details..."
              />
            </label>

            <div className="form-grid">
              <label className="field-label">
                Status
                <select
                  value={issueState}
                  onChange={(e) => setIssueState(e.target.value)}
                >
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                Priority
                <select
                  value={issuePriority}
                  onChange={(e) => setIssuePriority(e.target.value)}
                >
                  {priorities.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="outline-button"
                onClick={() => setShowIssue(false)}
              >
                Cancel
              </button>

              <button className="dark-button" type="submit">
                Create issue
              </button>
            </div>
          </form>
        </div>
      )}

      {showSetup && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setShowSetup(false)}
        >
          <div
            className="issue-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">
                  WORKSPACE SETUP
                </span>
                <h2>
                  {!workspaces.length
                    ? "Create workspace"
                    : "Create project"}
                </h2>
              </div>

              <button
                type="button"
                className="tiny-icon"
                onClick={() => setShowSetup(false)}
              >
                <X size={18} />
              </button>
            </div>

            {!workspaces.length ? (
              <form onSubmit={createWorkspace}>
                <label className="field-label">
                  Workspace name
                  <input
                    required
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="My team"
                  />
                </label>

                <button className="dark-button" type="submit">
                  Create workspace
                </button>
              </form>
            ) : (
              <form onSubmit={createProject}>
                <label className="field-label">
                  Project name
                  <input
                    required
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Website redesign"
                  />
                </label>

                <label className="field-label">
                  Project identifier
                  <input
                    required
                    maxLength={10}
                    value={projectIdentifier}
                    onChange={(e) =>
                      setProjectIdentifier(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, "")
                      )
                    }
                    placeholder="WEB"
                  />
                </label>

                <button className="dark-button" type="submit">
                  Create project
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
