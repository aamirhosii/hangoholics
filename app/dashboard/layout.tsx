import type React from "react"
import "../globals.css"
import "./dashboard-fixes.css"
import type { Metadata } from "next"
import { ThemeProvider } from "@/components/theme-provider"

export const metadata: Metadata = {
  title: "Dashboard | Plan Dropper",
  description: "Manage your plans and events",
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <div className="dashboard-container">{children}</div>
    </ThemeProvider>
  )
}
