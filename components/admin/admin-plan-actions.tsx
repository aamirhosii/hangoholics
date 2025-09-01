"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Trash2, AlertTriangle, RefreshCw } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  updatePlanVerificationStatus,
  deletePlan,
  resetSuspiciousFlag,
  recalculateHotness,
} from "@/actions/admin-actions"
import { toast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { createNotification } from "@/actions/notification-actions"

interface AdminPlanActionsProps {
  plan: any
}

export default function AdminPlanActions({ plan }: AdminPlanActionsProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  // Update the handleVerifyPlan function to include notification
  const handleVerifyPlan = async () => {
    setIsLoading(true)
    try {
      await updatePlanVerificationStatus(plan.id, true)

      // Send notification to the plan creator
      await createNotification({
        userId: plan.user_id,
        type: "plan_update",
        title: "Plan Approved",
        message: `Your plan "${plan.title}" has been approved by an admin.`,
        data: { planId: plan.id },
        link: `/plans/${plan.id}`,
      })

      toast({
        title: "Success",
        description: "Plan has been verified",
      })
      router.refresh()
    } catch (error) {
      console.error("Error verifying plan:", error)
      toast({
        title: "Error",
        description: "Failed to verify plan",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Update the handleRejectPlan function to include notification
  const handleRejectPlan = async () => {
    setIsLoading(true)
    try {
      await updatePlanVerificationStatus(plan.id, false)

      // Send notification to the plan creator
      await createNotification({
        userId: plan.user_id,
        type: "plan_update",
        title: "Plan Rejected",
        message: `Your plan "${plan.title}" has been rejected by an admin.`,
        data: { planId: plan.id },
        link: `/plans/${plan.id}`,
      })

      toast({
        title: "Success",
        description: "Plan has been rejected",
      })
      router.refresh()
    } catch (error) {
      console.error("Error rejecting plan:", error)
      toast({
        title: "Error",
        description: "Failed to reject plan",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleVerificationStatus = async () => {
    if (plan.verify_status) {
      handleRejectPlan()
    } else {
      handleVerifyPlan()
    }
  }

  const handleDeletePlan = async () => {
    setIsLoading(true)
    try {
      await deletePlan(plan.id)
      toast({
        title: "Success",
        description: "Plan deleted successfully",
        variant: "default",
      })
      router.push("/admin/plans")
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete plan",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
      setIsDeleteDialogOpen(false)
    }
  }

  const handleResetSuspiciousFlag = async () => {
    setIsLoading(true)
    try {
      await resetSuspiciousFlag(plan.id)
      toast({
        title: "Success",
        description: "Suspicious flag reset successfully",
        variant: "default",
      })
      router.refresh()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reset suspicious flag",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRecalculateHotness = async () => {
    setIsLoading(true)
    try {
      await recalculateHotness(plan.id)
      toast({
        title: "Success",
        description: "Hotness score recalculated successfully",
        variant: "default",
      })
      router.refresh()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to recalculate hotness score",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={plan.verify_status ? "outline" : "default"}
          onClick={handleToggleVerificationStatus}
          disabled={isLoading}
          className={plan.verify_status ? "border-green-200 text-green-700" : "bg-green-600 hover:bg-green-700"}
        >
          {plan.verify_status ? (
            <>
              <XCircle className="h-4 w-4 mr-2" />
              Unverify Plan
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4 mr-2" />
              Verify Plan
            </>
          )}
        </Button>

        {plan.suspicious_activity_detected && (
          <Button
            variant="outline"
            onClick={handleResetSuspiciousFlag}
            disabled={isLoading}
            className="border-amber-200 text-amber-700"
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Reset Suspicious Flag
          </Button>
        )}

        <Button
          variant="outline"
          onClick={handleRecalculateHotness}
          disabled={isLoading}
          className="border-[#cdb4e0] text-[#3e3446] hover:bg-[#f5eefb]"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Recalculate Hotness
        </Button>

        <Button
          variant="outline"
          onClick={() => setIsDeleteDialogOpen(true)}
          disabled={isLoading}
          className="border-red-200 text-red-700"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Plan
        </Button>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the plan "{plan.title}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={handleDeletePlan}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
