"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { FolderKanban, Plus, Search, X, ArrowUpRight } from "lucide-react"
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
  description?: string | null
  created_at?: string
}

const projectSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters"),
  identifier: z
    .string()
    .trim()
    .min(2, "Identifier must contain at least 2 characters")
    .max(10, "Maximum 10 characters")
    .regex(/^[A-Z0-9]+$/, "Use uppercase English letters and numbers"),
  description: z.string().optional(),
})

type ProjectValues = z.infer<typeof projectSchema>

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

export default function ProjectsPage() {
  const queryClient = useQueryClient()

  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)

  const [authChecked, setAuthChecked] = useState(false)
  const [activeWorkspace, setActiveWorkspace] = useState("")
  const [search, setSearch] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      identifier: "",
      description: "",
    },
  })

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

        if (!cancelled) {
          const currentUser = data.user ?? data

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
      return Array.isArray(data) ? data : data.data ?? []
    },
    enabled: !!user,
  })

  const workspaces: WorkspaceItem[] = workspacesQuery.data ?? []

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

  const createProject = useMutation({
    mutationFn: async (values: ProjectValues) => {
      if (!currentWorkspace) {
        throw new Error("Workspace not found.")
      }

      const { data } = await api.post(
        `/workspaces/${currentWorkspace.slug}/projects`,
        {
          name: values.name.trim(),
          identifier: values.identifier.trim().toUpperCase(),
          description: values.description?.trim() || undefined,
        }
      )

      return data
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["projects", currentWorkspace?.slug],
      })

      form.reset()
      setShowCreate(false)
      setErrorMessage("")
    },
    onError: (error) => {
      setErrorMessage(getErrorMessage(error))
    },
  })

  const filteredProjects = projects.filter((project) => {
    const value =
      `${project.name} ${project.identifier} ${project.description ?? ""}`

    return value.toLowerCase().includes(search.toLowerCase())
  })

  if (!authChecked) {
    return (
      <div className="page-content">
        <p>Loading your account...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="page-content">
        <h1>Sign in required</h1>
        <p>Please sign in to view your projects.</p>
        <Link href="/workspace" className="dark-button">
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="page-content">
      <div className="projects-heading">
        <div>
          <div className="eyebrow">
            <FolderKanban size={15} />
            WORKSPACE
          </div>

          <h1>Projects</h1>

          <p className="page-description">
            Organize your team's work in projects.
          </p>
        </div>

        <button
          className="dark-button"
          onClick={() => {
            setErrorMessage("")
            setShowCreate(true)
          }}
          disabled={!currentWorkspace}
        >
          <Plus size={16} />
          New project
        </button>
      </div>

      {workspacesQuery.isLoading ? (
        <div className="projects-empty">
          Loading workspaces...
        </div>
      ) : workspacesQuery.isError ? (
        <div className="projects-empty">
          <h3>Could not load workspaces</h3>
          <p>{getErrorMessage(workspacesQuery.error)}</p>
          <button
            className="outline-button"
            onClick={() => workspacesQuery.refetch()}
          >
            Try again
          </button>
        </div>
      ) : !workspaces.length ? (
        <div className="projects-empty">
          <FolderKanban size={30} />
          <h3>No workspace found</h3>
          <p>Create a workspace before creating projects.</p>
          <Link href="/workspace" className="dark-button">
            Go to workspace
          </Link>
        </div>
      ) : (
        <>
          <div className="projects-toolbar">
            <div className="projects-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search projects..."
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

          {projectsQuery.isLoading ? (
            <div className="projects-empty">
              Loading projects...
            </div>
          ) : projectsQuery.isError ? (
            <div className="projects-empty">
              <h3>Could not load projects</h3>
              <p>{getErrorMessage(projectsQuery.error)}</p>
              <button
                className="outline-button"
                onClick={() => projectsQuery.refetch()}
              >
                Try again
              </button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="projects-empty">
              <FolderKanban size={30} />
              <h3>
                {search ? "No matching projects" : "No projects yet"}
              </h3>
              <p>
                {search
                  ? "Try another search."
                  : "Create your first project to organize your work."}
              </p>

              {!search && (
                <button
                  className="dark-button"
                  onClick={() => setShowCreate(true)}
                >
                  <Plus size={15} />
                  Create project
                </button>
              )}
            </div>
          ) : (
            <div className="projects-grid">
              {filteredProjects.map((project) => (
                <Link
                  href="/workspace"
                  key={project.id}
                  className="project-card"
                >
                  <div className="project-card-top">
                    <div className="project-card-icon">
                      <FolderKanban size={20} />
                    </div>

                    <ArrowUpRight size={17} />
                  </div>

                  <span className="project-identifier">
                    {project.identifier}
                  </span>

                  <h3>{project.name}</h3>

                  <p>
                    {project.description || "No description provided."}
                  </p>
                </Link>
              ))}
            </div>
          )}

          <div className="projects-footer">
            Showing {filteredProjects.length} of {projects.length} projects
          </div>
        </>
      )}

      {showCreate && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setShowCreate(false)}
        >
          <form
            className="issue-modal"
            onSubmit={form.handleSubmit((values) =>
              createProject.mutate(values)
            )}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">NEW PROJECT</span>
                <h2>Create project</h2>
              </div>

              <button
                type="button"
                className="tiny-icon"
                onClick={() => setShowCreate(false)}
              >
                <X size={18} />
              </button>
            </div>

            <label className="field-label">
              Project name
              <input
                {...form.register("name")}
                placeholder="Website redesign"
              />
              {form.formState.errors.name && (
                <span className="form-error">
                  {form.formState.errors.name.message}
                </span>
              )}
            </label>

            <label className="field-label">
              Project identifier
              <input
                {...form.register("identifier", {
                  onChange: (event) => {
                    form.setValue(
                      "identifier",
                      event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                    )
                  },
                })}
                placeholder="WEB"
                maxLength={10}
              />
              {form.formState.errors.identifier && (
                <span className="form-error">
                  {form.formState.errors.identifier.message}
                </span>
              )}
            </label>

            <label className="field-label">
              Description
              <textarea
                {...form.register("description")}
                rows={3}
                placeholder="What is this project about?"
              />
            </label>

            {errorMessage && (
              <p className="form-error">{errorMessage}</p>
            )}

            <div className="modal-footer">
              <button
                type="button"
                className="outline-button"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="dark-button"
                disabled={createProject.isPending}
              >
                {createProject.isPending
                  ? "Creating..."
                  : "Create project"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}