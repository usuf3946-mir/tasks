import type { Task } from "./types"

export const initialTasks: Task[] = [
  { id: "1", code: "TM-101", title: "Set up project workspace and permissions", description: "Create the project structure and define who can access each area.", status: "Done", priority: "High", assignee: "Alex Morgan", initials: "AM", dueDate: "2026-12-18", labels: ["Setup", "Core"] },
  { id: "2", code: "TM-102", title: "Create the dashboard overview", description: "Show project progress, recent activity and the most important tasks.", status: "In Progress", priority: "Urgent", assignee: "Yusuf Mirzoev", initials: "YM", dueDate: "2026-12-29", labels: ["Design", "Frontend"] },
  { id: "3", code: "TM-103", title: "Build issue creation modal", description: "Allow members to add tasks with a title, description, priority and assignee.", status: "In Progress", priority: "High", assignee: "Sarah Chen", initials: "SC", dueDate: "2026-12-30", labels: ["Frontend"] },
  { id: "4", code: "TM-104", title: "Connect authentication endpoints", description: "Connect login, registration, refresh token and current-user endpoints.", status: "Todo", priority: "High", assignee: "Yusuf Mirzoev", initials: "YM", dueDate: "2027-01-04", labels: ["Backend", "Auth"] },
  { id: "5", code: "TM-105", title: "Add issue filters and search", description: "Filter tasks by status, priority, assignee and search text.", status: "Todo", priority: "Medium", assignee: "Alex Morgan", initials: "AM", dueDate: "2027-01-06", labels: ["Frontend"] },
  { id: "6", code: "TM-106", title: "Prepare database seed data", description: "Add sample workspace, project, members, states and issues.", status: "Backlog", priority: "Low", assignee: "Jamie Lee", initials: "JL", dueDate: "2027-01-10", labels: ["Backend"] },
  { id: "7", code: "TM-107", title: "Review responsive layout", description: "Check the workspace on laptop, tablet and mobile widths.", status: "Backlog", priority: "Medium", assignee: "Sarah Chen", initials: "SC", dueDate: "2027-01-12", labels: ["Design"] }
]
