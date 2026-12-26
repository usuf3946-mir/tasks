"use client"

import { useState } from "react"

const messages = {
  en: {
    projects: "Projects",
    issues: "Issues",
    addIssue: "Add issue",
    logout: "Log out",
    signIn: "Sign in",
    register: "Create account",
  },
  ru: {
    projects: "Проекты",
    issues: "Задачи",
    addIssue: "Добавить задачу",
    logout: "Выйти",
    signIn: "Войти",
    register: "Создать аккаунт",
  },
}

export function useI18n() {
  const [locale, setLocale] = useState<"en" | "ru">("en")

  return {
    locale,
    setLocale,
    t: (key: keyof typeof messages.en) => messages[locale][key],
  }
}