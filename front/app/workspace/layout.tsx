
import Sidebar from "@/components/layout/Sidebar"
import Topbar from "@/components/layout/Topbar"

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-layout">
        <Topbar />

        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  )
}
