
"use client"

import { useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  User,
  Mail,
  Camera,
  Lock,
  Save,
  Loader2,
  ShieldCheck,
} from "lucide-react"
import { api } from "@/lib/api"

type Profile = {
  id: string
  email: string
  display_name: string
  avatar_url?: string | null
}

const profileSchema = z.object({
  display_name: z.string().min(2, "Минимум 2 символа"),
  avatar_url: z.string().url("Введите правильную ссылку").or(z.literal("")),
})

const passwordSchema = z.object({
  current_password: z.string().min(1, "Введите текущий пароль"),
  new_password: z.string().min(8, "Минимум 8 символов"),
})

type ProfileForm = z.infer<typeof profileSchema>
type PasswordForm = z.infer<typeof passwordSchema>

export default function ProfilePage() {
  const queryClient = useQueryClient()

  const profileQuery = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data } = await api.get("/auth/me")
      return (data.user ?? data.data ?? data) as Profile
    },
  })

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      display_name: "",
      avatar_url: "",
    },
  })

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
    },
  })

  useEffect(() => {
    if (profileQuery.data) {
      profileForm.reset({
        display_name: profileQuery.data.display_name ?? "",
        avatar_url: profileQuery.data.avatar_url ?? "",
      })
    }
  }, [profileQuery.data, profileForm])

  const updateProfile = useMutation({
    mutationFn: async (values: ProfileForm) => {
      const { data } = await api.patch("/auth/me", {
        display_name: values.display_name,
        avatar_url: values.avatar_url || null,
      })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] })
      queryClient.invalidateQueries({ queryKey: ["auth"] })
    },
  })

  const changePassword = useMutation({
    mutationFn: async (values: PasswordForm) => {
      const { data } = await api.post("/auth/change-password", {
        current_password: values.current_password,
        new_password: values.new_password,
      })
      return data
    },
    onSuccess: () => {
      passwordForm.reset()
    },
  })

  const profile = profileQuery.data

  if (profileQuery.isLoading) {
    return (
      <div className="profile-loading">
        <Loader2 size={22} className="profile-spin" />
        Loading profile...
      </div>
    )
  }

  if (profileQuery.isError || !profile) {
    return (
      <div className="profile-page">
        <div className="profile-error">
          Не удалось загрузить профиль.
          <button onClick={() => profileQuery.refetch()}>
            Повторить
          </button>
        </div>
      </div>
    )
  }

  const initials = profile.display_name
    ? profile.display_name.slice(0, 2).toUpperCase()
    : profile.email.slice(0, 2).toUpperCase()

  return (
    <main className="profile-page">
      <div className="profile-heading">
        <div>
          <h1>My Profile</h1>
          <p>Manage your personal information and account security.</p>
        </div>
      </div>

      <section className="profile-card">
        <div className="profile-card-heading">
          <div className="profile-heading-icon">
            <User size={19} />
          </div>
          <div>
            <h2>Personal information</h2>
            <p>Update your profile details.</p>
          </div>
        </div>

        <div className="profile-avatar-section">
          <div className="profile-avatar">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile avatar" />
            ) : (
              initials
            )}
          </div>

          <div>
            <strong>{profile.display_name || "User"}</strong>
            <p>{profile.email}</p>
          </div>
        </div>

        <form
          className="profile-form"
          onSubmit={profileForm.handleSubmit((values) =>
            updateProfile.mutate(values)
          )}
        >
          <label>
            Display name
            <div className="profile-input-wrapper">
              <User size={17} />
              <input
                {...profileForm.register("display_name")}
                placeholder="Your name"
              />
            </div>
            {profileForm.formState.errors.display_name && (
              <span className="profile-field-error">
                {profileForm.formState.errors.display_name.message}
              </span>
            )}
          </label>

          <label>
            Email address
            <div className="profile-input-wrapper profile-disabled">
              <Mail size={17} />
              <input value={profile.email} disabled />
            </div>
            <span className="profile-hint">
              Email address cannot be changed here.
            </span>
          </label>

          <label>
            Avatar URL
            <div className="profile-input-wrapper">
              <Camera size={17} />
              <input
                {...profileForm.register("avatar_url")}
                placeholder="https://example.com/avatar.png"
              />
            </div>
            {profileForm.formState.errors.avatar_url && (
              <span className="profile-field-error">
                {profileForm.formState.errors.avatar_url.message}
              </span>
            )}
          </label>

          {updateProfile.isSuccess && (
            <div className="profile-success">
              Profile updated successfully.
            </div>
          )}

          {updateProfile.isError && (
            <div className="profile-field-error">
              Не удалось обновить профиль. Проверь backend.
            </div>
          )}

          <button
            className="profile-save-button"
            type="submit"
            disabled={updateProfile.isPending}
          >
            {updateProfile.isPending ? (
              <Loader2 size={17} className="profile-spin" />
            ) : (
              <Save size={17} />
            )}
            Save changes
          </button>
        </form>
      </section>

      <section className="profile-card">
        <div className="profile-card-heading">
          <div className="profile-heading-icon">
            <ShieldCheck size={19} />
          </div>
          <div>
            <h2>Security</h2>
            <p>Change your account password.</p>
          </div>
        </div>

        <form
          className="profile-form"
          onSubmit={passwordForm.handleSubmit((values) =>
            changePassword.mutate(values)
          )}
        >
          <label>
            Current password
            <div className="profile-input-wrapper">
              <Lock size={17} />
              <input
                type="password"
                {...passwordForm.register("current_password")}
                placeholder="Enter current password"
              />
            </div>
            {passwordForm.formState.errors.current_password && (
              <span className="profile-field-error">
                {passwordForm.formState.errors.current_password.message}
              </span>
            )}
          </label>

          <label>
            New password
            <div className="profile-input-wrapper">
              <Lock size={17} />
              <input
                type="password"
                {...passwordForm.register("new_password")}
                placeholder="Enter new password"
              />
            </div>
            {passwordForm.formState.errors.new_password && (
              <span className="profile-field-error">
                {passwordForm.formState.errors.new_password.message}
              </span>
            )}
          </label>

          {changePassword.isSuccess && (
            <div className="profile-success">
              Password changed successfully.
            </div>
          )}

          {changePassword.isError && (
            <div className="profile-field-error">
              Не удалось сменить пароль. Проверь текущий пароль.
            </div>
          )}

          <button
            className="profile-save-button"
            type="submit"
            disabled={changePassword.isPending}
          >
            {changePassword.isPending ? (
              <Loader2 size={17} className="profile-spin" />
            ) : (
              <Lock size={17} />
            )}
            Change password
          </button>
        </form>
      </section>
    </main>
  )
}
