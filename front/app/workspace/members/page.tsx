
"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Users,
  Search,
  UserPlus,
  MoreHorizontal,
  Mail,
  Shield,
  Trash2,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react"
import { api } from "@/lib/api"

type Workspace = {
  id?: string
  name?: string
  slug: string
}

type Member = {
  id?: string
  user_id?: string
  email?: string
  name?: string
  display_name?: string
  avatar_url?: string | null
  role?: string
  created_at?: string
  user?: {
    id?: string
    email?: string
    name?: string
    display_name?: string
    avatar_url?: string | null
  }
}

function getArray(data: any): any[] {
  if (Array.isArray(data)) return data

  if (Array.isArray(data?.data)) return data.data
  if (Array.isArray(data?.members)) return data.members
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.results)) return data.results

  if (Array.isArray(data?.data?.members)) return data.data.members
  if (Array.isArray(data?.data?.items)) return data.data.items
  if (Array.isArray(data?.data?.results)) return data.data.results

  return []
}

function getMemberId(member: Member) {
  return (
    member.user_id ||
    member.user?.id ||
    member.id ||
    ""
  )
}

function getMemberEmail(member: Member) {
  return (
    member.email ||
    member.user?.email ||
    ""
  )
}

function getMemberName(member: Member) {
  return (
    member.display_name ||
    member.name ||
    member.user?.display_name ||
    member.user?.name ||
    getMemberEmail(member) ||
    "Unknown user"
  )
}

function getMemberRole(member: Member) {
  return member.role || "member"
}

function getInitials(member: Member) {
  return getMemberName(member).slice(0, 2).toUpperCase()
}

const inviteSchema = z.object({
  email: z.string().email("Введите правильный email"),
  role: z.enum(["admin", "member"]),
})

type InviteForm = z.infer<typeof inviteSchema>

export default function MembersPage() {
  const queryClient = useQueryClient()

  const [selectedWorkspace, setSelectedWorkspace] = useState("")
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [showInvite, setShowInvite] = useState(false)
  const [menuMember, setMenuMember] = useState<string | null>(null)

  const workspaceQuery = useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const { data } = await api.get("/workspaces/")
      return getArray(data) as Workspace[]
    },
  })

  const workspaces = workspaceQuery.data ?? []

  const workspaceSlug =
    workspaces.find(
      (workspace) => workspace.slug === selectedWorkspace
    )?.slug ||
    workspaces[0]?.slug ||
    ""

  const membersQuery = useQuery({
    queryKey: ["members", workspaceSlug],
    enabled: !!workspaceSlug,
    queryFn: async () => {
      const { data } = await api.get(
        `/workspaces/${workspaceSlug}/members`
      )

      return getArray(data) as Member[]
    },
  })

  const inviteForm = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      role: "member",
    },
  })

  const inviteMutation = useMutation({
    mutationFn: async (values: InviteForm) => {
      const { data } = await api.post(
        `/workspaces/${workspaceSlug}/members/invite`,
        {
          email: values.email,
          role: values.role,
        }
      )

      return data
    },
    onSuccess: () => {
      inviteForm.reset()
      setShowInvite(false)

      queryClient.invalidateQueries({
        queryKey: ["members", workspaceSlug],
      })
    },
  })

  const roleMutation = useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string
      role: string
    }) => {
      const { data } = await api.patch(
        `/workspaces/${workspaceSlug}/members/${userId}`,
        { role }
      )

      return data
    },
    onSuccess: () => {
      setMenuMember(null)

      queryClient.invalidateQueries({
        queryKey: ["members", workspaceSlug],
      })
    },
  })

  const removeMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.delete(
        `/workspaces/${workspaceSlug}/members/${userId}`
      )

      return data
    },
    onSuccess: () => {
      setMenuMember(null)

      queryClient.invalidateQueries({
        queryKey: ["members", workspaceSlug],
      })
    },
  })

  const members = membersQuery.data ?? []

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const name = getMemberName(member).toLowerCase()
      const email = getMemberEmail(member).toLowerCase()
      const role = getMemberRole(member).toLowerCase()

      const matchesSearch =
        name.includes(search.toLowerCase()) ||
        email.includes(search.toLowerCase())

      const matchesRole =
        roleFilter === "all" || role === roleFilter

      return matchesSearch && matchesRole
    })
  }, [members, search, roleFilter])

  const admins = members.filter(
    (member) => getMemberRole(member).toLowerCase() === "admin"
  ).length

  if (workspaceQuery.isLoading) {
    return (
      <div className="members-loading">
        <Loader2 size={22} className="members-spin" />
        Loading workspace...
      </div>
    )
  }

  if (workspaceQuery.isError) {
    return (
      <div className="members-page">
        <div className="members-empty">
          Не удалось загрузить Workspaces.
          <button onClick={() => workspaceQuery.refetch()}>
            Повторить
          </button>
        </div>
      </div>
    )
  }

  if (workspaces.length === 0) {
    return (
      <div className="members-page">
        <div className="members-empty">
          <Users size={30} />
          <strong>No workspaces found</strong>
          <span>Сначала создай Workspace.</span>
        </div>
      </div>
    )
  }

  return (
    <main className="members-page">
      <div className="members-heading">
        <div>
          <h1>Members</h1>
          <p>Manage your workspace members and permissions.</p>
        </div>

        <button
          className="members-primary-button"
          onClick={() => setShowInvite(true)}
        >
          <UserPlus size={17} />
          Invite member
        </button>
      </div>

      <section className="members-stats">
        <div className="members-stat-card">
          <div className="members-stat-icon">
            <Users size={19} />
          </div>

          <div>
            <span>Total members</span>
            <strong>{members.length}</strong>
          </div>
        </div>

        <div className="members-stat-card">
          <div className="members-stat-icon">
            <Shield size={19} />
          </div>

          <div>
            <span>Administrators</span>
            <strong>{admins}</strong>
          </div>
        </div>
      </section>

      <section className="members-panel">
        <div className="members-toolbar">
          <div className="members-search">
            <Search size={17} />

            <input
              placeholder="Search members..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={workspaceSlug}
            onChange={(event) =>
              setSelectedWorkspace(event.target.value)
            }
            className="members-select"
          >
            {workspaces.map((workspace, index) => (
              <option
                key={workspace.id || workspace.slug || index}
                value={workspace.slug}
              >
                {workspace.name || workspace.slug}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="members-select"
          >
            <option value="all">All roles</option>
            <option value="admin">Admin</option>
            <option value="member">Member</option>
          </select>

          <button
            className="members-icon-button"
            onClick={() => membersQuery.refetch()}
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {membersQuery.isLoading ? (
          <div className="members-empty">
            <Loader2 size={22} className="members-spin" />
            Loading members...
          </div>
        ) : membersQuery.isError ? (
          <div className="members-empty">
            Не удалось загрузить участников.

            <button onClick={() => membersQuery.refetch()}>
              Повторить
            </button>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="members-empty">
            <Users size={30} />
            <strong>No members found</strong>
            <span>
              Try changing your search or invite someone.
            </span>
          </div>
        ) : (
          <div className="members-table">
            <div className="members-table-header">
              <span>Member</span>
              <span>Role</span>
              <span>Joined</span>
              <span></span>
            </div>

            {filteredMembers.map((member, index) => {
              const memberId = getMemberId(member)
              const email = getMemberEmail(member)
              const role = getMemberRole(member)

              const memberKey =
                memberId || email || `member-${index}`

              return (
                <div className="members-row" key={memberKey}>
                  <div className="members-person">
                    <div className="members-avatar">
                      {member.avatar_url || member.user?.avatar_url ? (
                        <img
                          src={
                            member.avatar_url ||
                            member.user?.avatar_url ||
                            ""
                          }
                          alt=""
                        />
                      ) : (
                        getInitials(member)
                      )}
                    </div>

                    <div>
                      <strong>{getMemberName(member)}</strong>
                      <span>{email || "Email unavailable"}</span>
                    </div>
                  </div>

                  <div>
                    <span
                      className={`members-role ${
                        role.toLowerCase() === "admin"
                          ? "members-role-admin"
                          : ""
                      }`}
                    >
                      {role}
                    </span>
                  </div>

                  <span className="members-date">
                    {member.created_at &&
                    !Number.isNaN(Date.parse(member.created_at))
                      ? new Date(member.created_at).toLocaleDateString()
                      : "—"}
                  </span>

                  <div className="members-actions">
                    <button
                      className="members-icon-button"
                      onClick={() =>
                        setMenuMember(
                          menuMember === memberKey
                            ? null
                            : memberKey
                        )
                      }
                      title="Member actions"
                    >
                      <MoreHorizontal size={19} />
                    </button>

                    {menuMember === memberKey && (
                      <div className="members-menu">
                        {memberId && (
                          <>
                            {role.toLowerCase() !== "admin" ? (
                              <button
                                onClick={() =>
                                  roleMutation.mutate({
                                    userId: memberId,
                                    role: "admin",
                                  })
                                }
                                disabled={roleMutation.isPending}
                              >
                                <Shield size={15} />
                                Make admin
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  roleMutation.mutate({
                                    userId: memberId,
                                    role: "member",
                                  })
                                }
                                disabled={roleMutation.isPending}
                              >
                                <Users size={15} />
                                Make member
                              </button>
                            )}

                            <button
                              className="members-delete-action"
                              disabled={removeMutation.isPending}
                              onClick={() => {
                                const confirmed = window.confirm(
                                  `Remove ${getMemberName(member)} from workspace?`
                                )

                                if (confirmed) {
                                  removeMutation.mutate(memberId)
                                }
                              }}
                            >
                              <Trash2 size={15} />
                              Remove member
                            </button>
                          </>
                        )}

                        {!memberId && (
                          <span className="members-menu-message">
                            Member ID unavailable
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="members-footer">
          Showing {filteredMembers.length} of {members.length} members
        </div>
      </section>

      {showInvite && (
        <div
          className="members-modal-overlay"
          onClick={() => setShowInvite(false)}
        >
          <div
            className="members-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="members-modal-heading">
              <div>
                <h2>Invite member</h2>
                <p>
                  Send an invitation to join your workspace.
                </p>
              </div>

              <button
                className="members-icon-button"
                onClick={() => setShowInvite(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form
              className="members-invite-form"
              onSubmit={inviteForm.handleSubmit((values) =>
                inviteMutation.mutate(values)
              )}
            >
              <label>
                Email address

                <div className="members-input-wrapper">
                  <Mail size={17} />

                  <input
                    {...inviteForm.register("email")}
                    placeholder="name@example.com"
                  />
                </div>

                {inviteForm.formState.errors.email && (
                  <span className="members-error">
                    {inviteForm.formState.errors.email.message}
                  </span>
                )}
              </label>

              <label>
                Workspace role

                <select {...inviteForm.register("role")}>
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </label>

              {inviteMutation.isError && (
                <span className="members-error">
                  Не удалось отправить приглашение.
                  Проверь ответ backend.
                </span>
              )}

              <button
                className="members-primary-button members-invite-submit"
                type="submit"
                disabled={inviteMutation.isPending}
              >
                {inviteMutation.isPending ? (
                  <Loader2 size={17} className="members-spin" />
                ) : (
                  <UserPlus size={17} />
                )}

                Send invitation
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
