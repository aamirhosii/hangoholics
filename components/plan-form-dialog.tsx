"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import PlanForm from "./plan-form"

// Create a global variable to store the open function
declare global {
  interface Window {
    openPlanForm?: () => void
  }
}

export default function PlanFormDialog() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const isExplorePage = pathname === "/explore" || pathname?.startsWith("/explore/")

  useEffect(() => {
    // Make the open function available globally
    window.openPlanForm = () => {
      console.log("Global openPlanForm called")
      setOpen(true)
    }

    // Listen for the custom event
    const handleOpenPlanForm = () => {
      console.log("Received open-plan-form event")
      setOpen(true)
    }

    document.addEventListener("open-plan-form", handleOpenPlanForm)

    return () => {
      document.removeEventListener("open-plan-form", handleOpenPlanForm)
      window.openPlanForm = undefined
    }
  }, [])

  const handleSuccess = () => {
    setOpen(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-purple-800">Drop a Plan</DialogTitle>
          </DialogHeader>
          <div className="max-h-[calc(90vh-120px)] overflow-y-auto pr-4">
            <PlanForm inDialog={true} onSuccess={handleSuccess} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
