"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, MoreHorizontal, Eye, Trash2, AlertTriangle, Loader2, Lock, Globe } from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { updatePlanVerificationStatus, deletePlan } from "@/actions/admin-actions"
import { toast } from "@/components/ui/use-toast"
import { createNotification } from "@/actions/notification-actions"

// Update the component props to accept plans directly
interface AdminPlanTableProps {
  plans: any[]
}

export default function AdminPlanTable({ plans = [] }: AdminPlanTableProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [planToDelete, setPlanToDelete] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Remove the useEffect and fetchPlans function since we're now receiving plans as props

  const handleToggleVerificationStatus = async (
    planId: string,
    currentStatus: boolean,
    planTitle: string,
    userId: string,
  ) => {
    try {
      await updatePlanVerificationStatus(planId, !currentStatus)

      // Send notification to the plan creator
      await createNotification({
        userId: userId,
        type: "plan_update",
        title: !currentStatus ? "Plan Approved" : "Plan Verification Removed",
        message: !currentStatus
          ? `Your plan "${planTitle}" has been approved by an admin.`
          : `Your plan "${planTitle}" verification status has been removed by an admin.`,
        data: { planId: planId },
        link: `/plans/${planId}`,
      })

      toast({
        title: "Success",
        description: `Plan verification status updated successfully`,
        variant: "default",
      })
      // Refresh the data
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update plan verification status",
        variant: "destructive",
      })
    }
  }

  const handleDeletePlan = async () => {
    if (!planToDelete) return

    try {
      // Send notification to the plan creator before deleting
      await createNotification({
        userId: planToDelete.user_id,
        type: "plan_update",
        title: "Plan Deleted",
        message: `Your plan "${planToDelete.title}" has been deleted by an admin.`,
        data: { planTitle: planToDelete.title },
      })

      await deletePlan(planToDelete.id)
      setIsDeleteDialogOpen(false)
      setPlanToDelete(null)
      toast({
        title: "Success",
        description: "Plan deleted successfully",
        variant: "default",
      })
      // Refresh the data
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete plan",
        variant: "destructive",
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2">Loading plans...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500 mb-2">{error}</p>
        <Button onClick={() => {}} variant="outline">
          Try Again
        </Button>
      </div>
    )
  }

  if (!plans.length) {
    return <p className="text-gray-500 text-center py-4">No plans found</p>
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Creator</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.map((plan) => (
              <TableRow key={plan.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {plan.title}
                    {plan.suspicious_activity_detected && (
                      <AlertTriangle className="h-4 w-4 text-amber-500" title="Suspicious activity detected" />
                    )}
                  </div>
                </TableCell>
                <TableCell>{plan.users?.name || plan.user_name || "Unknown"}</TableCell>
                <TableCell>
                  <div className="text-sm">{plan.time ? format(new Date(plan.time), "MMM d, yyyy") : "N/A"}</div>
                  <div className="text-xs text-gray-500">
                    Created {plan.created_at ? formatDistanceToNow(new Date(plan.created_at)) + " ago" : "N/A"}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="bg-gray-50">
                    {plan.category || "Uncategorized"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {plan.visibility === "private" ? (
                    <Badge className="bg-purple-100 text-purple-800 border-purple-200 flex items-center gap-1 w-fit">
                      <Lock className="h-3 w-3" />
                      Private
                    </Badge>
                  ) : (
                    <Badge className="bg-blue-100 text-blue-800 border-blue-200 flex items-center gap-1 w-fit">
                      <Globe className="h-3 w-3" />
                      Public
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {plan.verify_status ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                      <XCircle className="h-3 w-3 mr-1" />
                      Unverified
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <Link href={`/admin/plans/${plan.id}`}>
                        <DropdownMenuItem>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuItem
                        onClick={() =>
                          handleToggleVerificationStatus(plan.id, !!plan.verify_status, plan.title, plan.user_id)
                        }
                      >
                        {plan.verify_status ? (
                          <>
                            <XCircle className="h-4 w-4 mr-2" />
                            Unverify
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Verify
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          setPlanToDelete(plan)
                          setIsDeleteDialogOpen(true)
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the plan "{planToDelete?.title}". This action cannot be undone.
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
