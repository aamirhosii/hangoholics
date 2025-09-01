"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, Loader2, AlertTriangle, MapPin, Calendar } from "lucide-react"
import { format } from "date-fns"
import { toast } from "@/components/ui/use-toast"
import { Card, CardContent } from "@/components/ui/card"

interface Plan {
  id: string
  title: string
  description?: string
  location: string
  time: string
  user_id: string
  users?: {
    name: string
    email: string
  }
  suspicious_activity_detected?: boolean
  [key: string]: any
}

interface PlanApprovalListProps {
  plans: Plan[]
}

export function PlanApprovalList({ plans }: PlanApprovalListProps) {
  const [loadingStates, setLoadingStates] = useState<Record<string, { approving: boolean; rejecting: boolean }>>({})

  const handleApprove = async (planId: string) => {
    setLoadingStates((prev) => ({
      ...prev,
      [planId]: { ...prev[planId], approving: true },
    }))

    try {
      // Call the API to approve the plan
      const response = await fetch(`/api/admin/plans/${planId}/approve`, {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to approve plan")
      }

      toast({
        title: "Success",
        description: "Plan approved successfully",
      })

      // Remove the plan from the list
      const planElement = document.getElementById(`plan-${planId}`)
      if (planElement) {
        planElement.style.display = "none"
      }
    } catch (error) {
      console.error("Error approving plan:", error)
      toast({
        title: "Error",
        description: "Failed to approve plan",
        variant: "destructive",
      })
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        [planId]: { ...prev[planId], approving: false },
      }))
    }
  }

  const handleReject = async (planId: string) => {
    setLoadingStates((prev) => ({
      ...prev,
      [planId]: { ...prev[planId], rejecting: true },
    }))

    try {
      // Call the API to reject the plan
      const response = await fetch(`/api/admin/plans/${planId}/reject`, {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to reject plan")
      }

      toast({
        title: "Success",
        description: "Plan rejected successfully",
      })

      // Remove the plan from the list
      const planElement = document.getElementById(`plan-${planId}`)
      if (planElement) {
        planElement.style.display = "none"
      }
    } catch (error) {
      console.error("Error rejecting plan:", error)
      toast({
        title: "Error",
        description: "Failed to reject plan",
        variant: "destructive",
      })
    } finally {
      setLoadingStates((prev) => ({
        ...prev,
        [planId]: { ...prev[planId], rejecting: false },
      }))
    }
  }

  if (!plans.length) {
    return (
      <Card className="border-none shadow-sm">
        <CardContent className="p-6 text-center">
          <div className="flex flex-col items-center justify-center py-8">
            <CheckCircle className="h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">All caught up!</h3>
            <p className="text-gray-500 mt-1">No plans pending approval</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {plans.map((plan) => (
        <Card key={plan.id} id={`plan-${plan.id}`} className="overflow-hidden">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-medium text-gray-900 truncate">{plan.title}</h3>
                  {plan.suspicious_activity_detected && (
                    <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Suspicious
                    </Badge>
                  )}
                </div>

                <div className="mt-2">
                  <span className="text-sm text-gray-600">Created by: {plan.users?.name || "Unknown"}</span>
                </div>

                <div className="grid grid-cols-1 gap-2 mt-3">
                  <div className="flex items-center text-sm text-gray-500">
                    <MapPin className="h-4 w-4 mr-1 text-gray-400 flex-shrink-0" />
                    <span className="truncate">{plan.location}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <Calendar className="h-4 w-4 mr-1 text-gray-400 flex-shrink-0" />
                    <span>{plan.time ? format(new Date(plan.time), "MMM d, yyyy h:mm a") : "No date"}</span>
                  </div>
                </div>

                {plan.description && (
                  <div className="mt-3">
                    <p className="text-sm text-gray-700 line-clamp-2">{plan.description}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50"
                onClick={() => handleReject(plan.id)}
                disabled={loadingStates[plan.id]?.approving || loadingStates[plan.id]?.rejecting}
              >
                {loadingStates[plan.id]?.rejecting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <XCircle className="h-4 w-4 mr-1" />
                )}
                Reject
              </Button>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={() => handleApprove(plan.id)}
                disabled={loadingStates[plan.id]?.approving || loadingStates[plan.id]?.rejecting}
              >
                {loadingStates[plan.id]?.approving ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-1" />
                )}
                Approve
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
