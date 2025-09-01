import { createServerSupabaseClient } from "@/lib/supabase-server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { format } from "date-fns"

export async function AdminRecentPlans() {
  const supabase = createServerSupabaseClient()

  // Get recent plans
  const { data: recentPlans } = await supabase
    .from("plans")
    .select("*, users(name)")
    .order("created_at", { ascending: false })
    .limit(5)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Plans</CardTitle>
      </CardHeader>
      <CardContent>
        {!recentPlans || recentPlans.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No plans created yet</p>
        ) : (
          <div className="space-y-4">
            {recentPlans.map((plan) => (
              <div key={plan.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <Link href={`/admin/plans/${plan.id}`} className="font-medium hover:underline">
                    {plan.title}
                  </Link>
                  <p className="text-sm text-gray-500">by {plan.users?.name || "Unknown"}</p>
                </div>
                <div className="text-sm text-gray-500">
                  {plan.created_at ? format(new Date(plan.created_at), "MMM d, yyyy") : ""}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 text-center">
          <Link href="/admin/plans" className="text-sm text-blue-600 hover:underline">
            View all plans
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
