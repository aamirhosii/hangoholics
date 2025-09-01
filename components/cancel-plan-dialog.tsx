"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { AlertTriangle } from "lucide-react"
import { cancelPlan } from "@/actions/plan-actions"

interface CancelPlanDialogProps {
  planId: string
  planTitle: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export default function CancelPlanDialog({ planId, planTitle, isOpen, onClose, onSuccess }: CancelPlanDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState("")

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setIsSubmitting(true)
      setError(null)

      // Call the imported server action
      await cancelPlan(planId, cancelReason)

      // Close the dialog
      onClose()

      // Call success callback if provided
      if (onSuccess) {
        onSuccess()
      }
    } catch (err) {
      console.error("Error canceling plan:", err)
      setError(err instanceof Error ? err.message : "Failed to cancel plan")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden">
        <DialogHeader className="p-6 bg-gradient-to-r from-red-100 to-orange-100">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold text-gray-800">Cancel Plan</DialogTitle>
            <AlertTriangle className="h-5 w-5 text-red-500" />
          </div>
        </DialogHeader>

        <form onSubmit={handleCancel} className="p-6 space-y-4">
          <div className="text-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Are you sure you want to cancel this plan?</h3>
            <p className="text-gray-600 mt-2">"{planTitle}"</p>
            <p className="text-sm text-gray-500 mt-4">
              All participants will be notified that this plan has been canceled.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Reason for cancellation (optional)</label>
            <Textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Let participants know why you're canceling..."
              className="min-h-[80px] resize-none"
            />
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Never mind
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black">
              {isSubmitting ? "Canceling..." : "Cancel Plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
