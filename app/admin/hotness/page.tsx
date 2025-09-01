import { Suspense } from "react"
import { createServerSupabaseClient } from "@/lib/supabase-server"

export default async function AdminHotnessPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Hotness Score Management</h1>

      <div className="grid gap-6">
        <Suspense fallback={<div>Loading hotness data...</div>}>
          <HotnessStats />
        </Suspense>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="p-4 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Manual Actions</h2>
            <div className="flex flex-col gap-2">
              <a
                href="/api/admin/recalculate-all-scores"
                target="_blank"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-center"
                rel="noreferrer"
              >
                Recalculate All Scores
              </a>
              <a
                href="/api/admin/reset-hotness-scores"
                target="_blank"
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-center"
                rel="noreferrer"
              >
                Reset All Scores to Zero
              </a>
            </div>
          </div>

          <div className="p-4 border rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Hotness Algorithm</h2>
            <div className="text-sm space-y-2">
              <p>
                <strong>Daily Score:</strong> 50% decay per day with no activity
              </p>
              <p>
                <strong>Weekly Score:</strong> 10% decay per day with no activity
              </p>
              <p>
                <strong>Monthly Score:</strong> 5% decay per day with no activity
              </p>
              <p>
                <strong>Score Formula:</strong> (views × 0.2) + (unique viewers × 0.3) + (recency × 0.2) + (engagement ×
                0.3)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

async function HotnessStats() {
  const supabase = createServerSupabaseClient()

  // Get count of plans with non-zero hotness scores
  const { data: hotPlansCount, error: countError } = await supabase
    .from("plans")
    .select("id", { count: "exact", head: true })
    .gt("hotness_score", 0)

  // Get top 5 hottest plans
  const { data: topPlans, error: topError } = await supabase
    .from("plans")
    .select(
      "id, title, hotness_score, daily_hotness_score, weekly_hotness_score, monthly_hotness_score, last_calculated_at",
    )
    .order("hotness_score", { ascending: false })
    .limit(5)

  if (countError || topError) {
    return <div className="text-red-500">Error loading hotness data</div>
  }

  return (
    <div className="space-y-6">
      <div className="p-4 bg-blue-50 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Hotness Overview</h2>
        <p className="text-2xl font-bold">{hotPlansCount} plans with non-zero hotness scores</p>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Top 5 Hottest Plans</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-2 text-left">Title</th>
                <th className="p-2 text-right">Daily Score</th>
                <th className="p-2 text-right">Weekly Score</th>
                <th className="p-2 text-right">Monthly Score</th>
                <th className="p-2 text-right">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {topPlans?.map((plan) => (
                <tr key={plan.id} className="border-t">
                  <td className="p-2">{plan.title}</td>
                  <td className="p-2 text-right">{plan.daily_hotness_score.toFixed(2)}</td>
                  <td className="p-2 text-right">{plan.weekly_hotness_score.toFixed(2)}</td>
                  <td className="p-2 text-right">{plan.monthly_hotness_score.toFixed(2)}</td>
                  <td className="p-2 text-right">{new Date(plan.last_calculated_at).toLocaleString()}</td>
                </tr>
              ))}
              {(!topPlans || topPlans.length === 0) && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-gray-500">
                    No plans with hotness scores found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
