
import { create } from "zustand"

export type User = {
  id: string
  email: string
  name?: string
  display_name: string
  avatar_url?: string | null
}

type AuthState = {
  user: User | null
  ready: boolean
  setUser: (user: User | null) => void
  setReady: (ready: boolean) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  ready: false,

  setUser: (user) => set({ user }),

  setReady: (ready) => set({ ready }),

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token")
      localStorage.removeItem("refresh_token")
    }

    set({ user: null, ready: true })
  },
}))
