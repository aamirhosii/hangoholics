"use client"

import { useState } from "react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { format, subDays, parseISO } from "date-fns"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface AdminAnalyticsOverviewProps {
  viewsData: any[]
  usersData: any[]
  plansData: any[]
}

export default function AdminAnalyticsOverview({ viewsData, usersData, plansData }: AdminAnalyticsOverviewProps) {
  const [timeRange, setTimeRange] = useState<"7days" | "30days" | "all">("7days")

  // Process data for the chart
  const processData = () => {
    const now = new Date()
    let startDate: Date

    if (timeRange === "7days") {
      startDate = subDays(now, 7)
    } else if (timeRange === "30days") {
      startDate = subDays(now, 30)
    } else {
      // Find the earliest date in all datasets
      const allDates = [
        ...viewsData.map((item) => new Date(item.created_at)),
        ...usersData.map((item) => new Date(item.created_at)),
        ...plansData.map((item) => new Date(item.created_at)),
      ]
      startDate = new Date(Math.min(...allDates.map((d) => d.getTime())))
    }

    // Create a map of dates
    const dateMap: Record<string, { date: string; views: number; users: number; plans: number }> = {}

    // Initialize dates
    let currentDate = startDate
    while (currentDate <= now) {
      const dateStr = format(currentDate, "yyyy-MM-dd")
      dateMap[dateStr] = {
        date: dateStr,
        views: 0,
        users: 0,
        plans: 0,
      }
      currentDate = new Date(currentDate.setDate(currentDate.getDate() + 1))
    }

    // Count views by day
    viewsData.forEach((item) => {
      const date = format(parseISO(item.created_at), "yyyy-MM-dd")
      if (dateMap[date]) {
        dateMap[date].views += 1
      }
    })

    // Count new users by day
    usersData.forEach((item) => {
      const date = format(parseISO(item.created_at), "yyyy-MM-dd")
      if (dateMap[date]) {
        dateMap[date].users += 1
      }
    })

    // Count new plans by day
    plansData.forEach((item) => {
      const date = format(parseISO(item.created_at), "yyyy-MM-dd")
      if (dateMap[date]) {
        dateMap[date].plans += 1
      }
    })

    // Convert map to array and sort by date
    return Object.values(dateMap).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }

  const chartData = processData()

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-medium">Platform Activity</h3>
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

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tickFormatter={(date) => format(new Date(date), "MMM d")} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip labelFormatter={(label) => format(new Date(label), "MMMM d, yyyy")} />
            <Legend />
            <Line
              type="monotone"
              dataKey="views"
              stroke="#0088FE"
              name="Views"
              strokeWidth={2}
              dot={{ r: 1 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="users"
              stroke="#00C49F"
              name="New Users"
              strokeWidth={2}
              dot={{ r: 1 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="plans"
              stroke="#FF8042"
              name="New Plans"
              strokeWidth={2}
              dot={{ r: 1 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="bg-blue-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-blue-800">Total Views</h4>
          <p className="text-2xl font-bold text-blue-800">{chartData.reduce((sum, item) => sum + item.views, 0)}</p>
        </div>
        <div className="bg-green-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-green-800">New Users</h4>
          <p className="text-2xl font-bold text-green-800">{chartData.reduce((sum, item) => sum + item.users, 0)}</p>
        </div>
        <div className="bg-amber-50 p-3 rounded-md">
          <h4 className="text-sm font-medium text-amber-800">New Plans</h4>
          <p className="text-2xl font-bold text-amber-800">{chartData.reduce((sum, item) => sum + item.plans, 0)}</p>
        </div>
      </div>
    </div>
  )
}
