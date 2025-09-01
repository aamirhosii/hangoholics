"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckSquare, CheckCircle, XCircle, MapPin, Calendar, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { toast } from "@/components/ui/use-toast"

interface Plan {
  id: string
  title: string
  time: string
  location: string
  category: string | null
  description: string | null
  user_id: string
  created_at: string
  users?: {
    name: string
    email: string
  }
}

interface ApprovalsClientProps {
  pendingPlans: Plan[]
}

export default function ApprovalsClient({ pendingPlans }: ApprovalsClientProps) {
  const [plans, setPlans] = useState<Plan[]>(pendingPlans)
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null)

  const handleApprove = async (planId: string) => {
    try {
      setProcessingPlanId(planId)
      const response = await fetch(`/api/admin/plans/${planId}/approve`, {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to approve plan")
      }

      setPlans(plans.filter((plan) => plan.id !== planId))
      toast({
        title: "Plan approved",
        description: "The plan has been successfully approved.",
      })
    } catch (error) {
      console.error("Error approving plan:", error)
      toast({
        title: "Error",
        description: "Failed to approve plan. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessingPlanId(null)
    }
  }

  const handleReject = async (planId: string) => {
    try {
      setProcessingPlanId(planId)
      const response = await fetch(`/api/admin/plans/${planId}/reject`, {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to reject plan")
      }

      setPlans(plans.filter((plan) => plan.id !== planId))
      toast({
        title: "Plan rejected",
        description: "The plan has been rejected.",
      })
    } catch (error) {
      console.error("Error rejecting plan:", error)
      toast({
        title: "Error",
        description: "Failed to reject plan. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessingPlanId(null)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Plan Approvals</h1>

      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium flex items-center">
            <CheckSquare className="h-5 w-5 mr-2 text-blue-600" />
            Plans Awaiting Approval
            <Badge className="ml-2 bg-blue-100 text-blue-800 border-blue-200">{plans.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {plans.length > 0 ? (
            <div className="space-y-4">
              {plans.map((plan) => (
                <Card key={plan.id} className="p-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="space-y-2">
                      <h3 className="font-medium text-lg">{plan.title}</h3>
                      <div className="flex flex-wrap gap-2 text-sm text-gray-500">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {plan.time ? format(new Date(plan.time), "PPp") : "No date"}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {plan.location}
                        </div>
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          {plan.users?.name || "Unknown user"}
                        </div>
                      </div>
                      {plan.category && (
                        <Badge variant="outline" className="bg-gray-50">
                          {plan.category}
                        </Badge>
                      )}
                      {plan.description && <p className="text-sm text-gray-600 mt-2">{plan.description}</p>}
                    </div>
                    <div className="flex items-center space-x-2 mt-4 md:mt-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleReject(plan.id)}
                        disabled={processingPlanId === plan.id}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-green-200 text-green-600 hover:bg-green-50 hover:text-green-700"
                        onClick={() => handleApprove(plan.id)}
                        disabled={processingPlanId === plan.id}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No plans waiting for approval</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
