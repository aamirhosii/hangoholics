"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import PrivatePlanForm from "./private-plan-form"
import { LockIcon } from "lucide-react"

interface CreatePrivatePlanButtonProps {
  variant?: "default" | "outline" | "ghost" | "link" | "destructive" | "secondary"
  size?: "default" | "sm" | "lg" | "icon"
  className?: string
}

export default function CreatePrivatePlanButton({
  variant = "default",
  size = "default",
  className = "bg-purple-600 hover:bg-purple-700 text-white",
}: CreatePrivatePlanButtonProps) {
  const [open, setOpen] = useState(false)

  const handleSuccess = () => {
    setOpen(false)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} variant={variant} size={size} className={className}>
        <LockIcon className="h-4 w-4 mr-2" />
        Private Plan
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-purple-800">Create Private Plan</DialogTitle>
          </DialogHeader>
          <div className="max-h-[calc(90vh-120px)] overflow-y-auto pr-4">
            <PrivatePlanForm onSuccess={handleSuccess} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
