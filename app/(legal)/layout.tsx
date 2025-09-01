import type React from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Legal Documents | Plan Dropper",
  description: "Privacy Policy and Terms of Use for Plan Dropper",
}

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="bg-white shadow-sm rounded-lg max-w-5xl mx-auto my-8">{children}</main>
    </div>
  )
}
