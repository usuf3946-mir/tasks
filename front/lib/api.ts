
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios"

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api",
  headers: {
    "Content-Type": "application/json",
  },
})

let refreshing: Promise<string | null> | null = null

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token")

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      typeof window !== "undefined" &&
      !original.url?.includes("/auth/")
    ) {
      original._retry = true

      const refreshToken = localStorage.getItem("refresh_token")

      if (refreshToken) {
        refreshing ??= api
          .post("/auth/refresh", {
            refreshToken,
          })
          .then(({ data }) => {
            localStorage.setItem("access_token", data.accessToken)

            if (data.refreshToken) {
              localStorage.setItem("refresh_token", data.refreshToken)
            }

            return data.accessToken as string
          })
          .catch(() => null)
          .finally(() => {
            refreshing = null
          })

        const token = await refreshing

        if (token) {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        }
      }

      localStorage.removeItem("access_token")
      localStorage.removeItem("refresh_token")

      window.dispatchEvent(new Event("taskman:unauthorized"))
    }

    return Promise.reject(error)
  }
)
