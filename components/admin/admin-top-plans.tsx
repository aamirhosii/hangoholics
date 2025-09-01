"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import Link from "next/link"
import { Eye } from "lucide-react"

interface AdminTopPlansProps {
  plans: any[]
}

export default function AdminTopPlans({ plans }: AdminTopPlansProps) {
  if (!plans || plans.length === 0) {
    return <p className="text-sm text-gray-500">No plans data available</p>
  }

  // Prepare data for the chart
  const chartData = plans
    .map((plan) => ({
      name: plan.title.length > 20 ? plan.title.substring(0, 20) + "..." : plan.title,
      hotness: plan.hotness_score || 0,
      views: plan.view_count || 0,
      id: plan.id,
    }))
    .sort((a, b) => b.hotness - a.hotness)

  return (
    <div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={150} />
            <Tooltip formatter={(value, name) => [value.toFixed(2), name === "hotness" ? "Hotness Score" : "Views"]} />
            <Bar dataKey="hotness" fill="#0088FE" name="Hotness Score" />
            <Bar dataKey="views" fill="#00C49F" name="Views" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4">
        <h4 className="text-sm font-medium mb-2">Top Plans by Hotness</h4>
        <div className="space-y-2">
          {plans.slice(0, 5).map((plan) => (
            <div key={plan.id} className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
              <div>
                <p className="font-medium text-sm">{plan.title}</p>
                <p className="text-xs text-gray-500">By {plan.user_name}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-gray-500">Hotness</p>
                  <p className="font-medium text-sm">{plan.hotness_score?.toFixed(2) || 0}</p>
                </div>
                <Link href={`/admin/plans/${plan.id}`}>
                  <Eye className="h-4 w-4 text-blue-600" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
