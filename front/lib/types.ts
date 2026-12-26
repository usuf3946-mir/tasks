export type TaskPriority = "Urgent" | "High" | "Medium" | "Low"
export type TaskStatus = "Backlog" | "Todo" | "In Progress" | "Done"

export type Task = {
  id: string
  code: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  assignee: string
  initials: string
  dueDate: string
  labels: string[]
}
