import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Task, TaskStatus } from "@/lib/types"
import { initialTasks } from "@/lib/demo-data"

type TaskStore = {
  tasks: Task[]
  addTask: (task: Task) => void
  updateStatus: (id: string, status: TaskStatus) => void
  deleteTask: (id: string) => void
}

export const useTaskStore = create<TaskStore>()(
  persist(
    (set) => ({
      tasks: initialTasks,

      addTask: (task) =>
        set((state) => ({
          tasks: [task, ...state.tasks],
        })),

      updateStatus: (id, status) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, status } : task
          ),
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        })),
    }),
    {
      name: "taskman-workspace",
    }
  )
)