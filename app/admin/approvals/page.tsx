import { createServerSupabaseClient } from "@/lib/supabase-server"
import { PlanApprovalList } from "@/components/admin/plan-approval-list"

export const dynamic = "force-dynamic"

export default async function AdminApprovalsPage() {
  const supabase = createServerSupabaseClient()

  // Fetch pending plans
  const { data: pendingPlans, error } = await supabase
    .from("plans")
    .select(`
      *,
      users:user_id (
        name,
        email
      )
    `)
    .eq("verify_status", false)
    .is("rejected", false)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching pending plans:", error)
  }

  return (
    <div className="space-y-4">
      <div className="px-4 pt-4 md:pt-0 md:px-0">
        <h1 className="text-2xl font-bold">Approvals</h1>
        <p className="text-gray-500 mt-1">Review and approve plans submitted by users</p>
      </div>

      <div className="px-4 md:px-0">
        <PlanApprovalList plans={pendingPlans || []} />
      </div>
    </div>
  )
}
