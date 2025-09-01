"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertTriangle, CheckCircle } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { PlanApprovalList } from "@/components/admin/plan-approval-list"

interface Plan {
  id: string
  title: string
  location: string
  time: string
  users?: {
    name: string
    email: string
  }
  [key: string]: any
}

interface AdminDashboardTabsProps {
  pendingPlans: Plan[]
  approvedPlans: Plan[]
  pendingCount: number
}

export function AdminDashboardTabs({ pendingPlans, approvedPlans, pendingCount }: AdminDashboardTabsProps) {
  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6">
        <h2 className="text-xl font-semibold mb-4">Plan Approvals</h2>

        <Tabs defaultValue="pending">
          <TabsList className="mb-4">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Pending
            </TabsTrigger>
            <TabsTrigger value="approved" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Recently Approved
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4">
            {pendingPlans.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No pending plans to approve</p>
            ) : (
              <PlanApprovalList plans={pendingPlans} />
            )}
            {pendingCount > 10 && (
              <div className="text-center mt-4">
                <Link href="/admin/approvals" className="text-blue-600 hover:underline">
                  View all {pendingCount} pending approvals
                </Link>
              </div>
            )}
          </TabsContent>

          <TabsContent value="approved" className="space-y-4">
            {approvedPlans.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No approved plans yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">Title</th>
                      <th className="text-left py-3 px-4">Creator</th>
                      <th className="text-left py-3 px-4">Location</th>
                      <th className="text-left py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {approvedPlans.map((plan) => (
                      <tr key={plan.id} className="border-b">
                        <td className="py-3 px-4">
                          <Link href={`/admin/plans/${plan.id}`} className="text-blue-600 hover:underline">
                            {plan.title}
                          </Link>
                        </td>
                        <td className="py-3 px-4">{plan.users?.name || "Unknown"}</td>
                        <td className="py-3 px-4">{plan.location}</td>
                        <td className="py-3 px-4">
                          {plan.time ? format(new Date(plan.time), "MMM d, yyyy") : "No date"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="text-center mt-4">
              <Link href="/admin/plans?status=verified" className="text-blue-600 hover:underline">
                View all approved plans
              </Link>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
