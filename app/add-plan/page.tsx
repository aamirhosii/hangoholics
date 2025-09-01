"use client"

import { useEffect, useState } from "react"
import PlanForm from "@/components/plan-form"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"

export default function AddPlanPage() {
  const router = useRouter()
  const [formOpened, setFormOpened] = useState(false)

  useEffect(() => {
    // Try to open the plan form dialog when this page loads
    if (typeof window.openPlanForm === "function") {
      window.openPlanForm()
      setFormOpened(true)
      // Redirect back after a short delay if the dialog opened
      setTimeout(() => {
        if (document.querySelector('[role="dialog"]')) {
          router.back()
        }
      }, 300)
    }
  }, [router])

  // If the dialog didn't open after a reasonable time, show the inline form
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!document.querySelector('[role="dialog"]')) {
        setFormOpened(false)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  const handleSuccess = () => {
    router.push("/")
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Button variant="ghost" className="flex items-center gap-2" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      {!formOpened && (
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-bold text-purple-700 mb-6">Drop a Plan</h1>
          <PlanForm onSuccess={handleSuccess} />
        </div>
      )}
    </div>
  )
}
