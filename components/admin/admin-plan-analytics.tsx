"use client"

import { useState } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { format, subDays, isWithinInterval } from "date-fns"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface AdminPlanAnalyticsProps {
  plan: any
  analytics: any[]
}

export default function AdminPlanAnalytics({ plan, analytics }: AdminPlanAnalyticsProps) {
  const [timeRange, setTimeRange] = useState<"7days" | "30days" | "all">("7days")

  if (!analytics || analytics.length === 0) {
    return <p className="text-sm text-gray-500">No analytics data available</p>
  }

  // Filter analytics based on time range
  const filteredAnalytics = analytics.filter((item) => {
    const date = new Date(item.created_at)
    const now = new Date()

    if (timeRange === "7days") {
      return isWithinInterval(date, {
        start: subDays(now, 7),
        end: now,
      })
    } else if (timeRange === "30days") {
      return isWithinInterval(date, {
        start: subDays(now, 30),
        end: now,
      })
    }

    return true
  })

  // Group analytics by day
  const analyticsByDay = filteredAnalytics.reduce((acc, item) => {
    const date = format(new Date(item.created_at), "yyyy-MM-dd")

    if (!acc[date]) {
      acc[date] = {
        date,
        views: 0,
        creatorViews: 0,
        suspiciousViews: 0,
      }
    }

    if (item.is_creator_view) {
      acc[date].creatorViews += 1
    } else if (item.is_potential_spam) {
      acc[date].suspiciousViews += 1
    } else {
      acc[date].views += 1
    }

    return acc
  }, {})

  const dailyData = Object.values(analyticsByDay).sort(
    (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )

  // Prepare data for pie chart
  const viewTypeData = [
    {
      name: "Legitimate Views",
      value: filteredAnalytics.filter((a) => !a.is_creator_view && !a.is_potential_spam).length,
    },
    { name: "Creator Views", value: filteredAnalytics.filter((a) => a.is_creator_view).length },
    { name: "Suspicious Views", value: filteredAnalytics.filter((a) => a.is_potential_spam).length },
  ].filter((item) => item.value > 0)

  const COLORS = ["#0088FE", "#00C49F", "#FF8042"]

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-medium">Plan Analytics</h3>
        <Tabs value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
          <TabsList className="grid w-full grid-cols-3 h-8">
            <TabsTrigger value="7days" className="text-xs">
              Last 7 Days
            </TabsTrigger>
            <TabsTrigger value="30days" className="text-xs">
              Last 30 Days
            </TabsTrigger>
            <TabsTrigger value="all" className="text-xs">
              All Time
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-medium mb-2">Views Over Time</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(date) => format(new Date(date), "MMM d")}
                  tick={{ fontSize: 12 }}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value, name) => [
                    value,
                    name === "views"
                      ? "Legitimate Views"
                      : name === "creatorViews"
                        ? "Creator Views"
                        : "Suspicious Views",
                  ]}
                  labelFormatter={(label) => format(new Date(label), "MMMM d, yyyy")}
                />
                <Bar dataKey="views" fill="#0088FE" name="Legitimate Views" />
                <Bar dataKey="creatorViews" fill="#00C49F" name="Creator Views" />
                <Bar dataKey="suspiciousViews" fill="#FF8042" name="Suspicious Views" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-medium mb-2">View Types</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={viewTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {viewTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [value, "Views"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="bg-blue-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-blue-800">Total Views</h4>
          <p className="text-2xl font-bold text-blue-800">{filteredAnalytics.length}</p>
        </div>
        <div className="bg-green-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-green-800">Unique Viewers</h4>
          <p className="text-2xl font-bold text-green-800">{plan.unique_view_count || 0}</p>
        </div>
        <div className="bg-purple-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-purple-800">Hotness Score</h4>
          <p className="text-2xl font-bold text-purple-800">{plan.hotness_score?.toFixed(2) || 0}</p>
        </div>
      </div>
    </div>
  )
}
