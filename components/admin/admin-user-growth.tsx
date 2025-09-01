"use client"

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { format, parseISO, startOfMonth, endOfMonth, eachMonthOfInterval } from "date-fns"

interface AdminUserGrowthProps {
  userData: any[]
}

export default function AdminUserGrowth({ userData }: AdminUserGrowthProps) {
  if (!userData || userData.length === 0) {
    return <p className="text-sm text-gray-500">No user data available</p>
  }

  // Process data for the chart
  const processData = () => {
    // Sort users by creation date
    const sortedUsers = [...userData].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    )

    if (sortedUsers.length === 0) return []

    // Get date range
    const firstDate = parseISO(sortedUsers[0].created_at)
    const lastDate = parseISO(sortedUsers[sortedUsers.length - 1].created_at)

    // Generate all months in the range
    const months = eachMonthOfInterval({
      start: startOfMonth(firstDate),
      end: endOfMonth(lastDate),
    })

    // Initialize data with 0 users for each month
    const monthlyData = months.map((month) => ({
      month: format(month, "yyyy-MM"),
      users: 0,
      totalUsers: 0,
    }))

    // Count users per month and calculate cumulative total
    let totalUsers = 0
    sortedUsers.forEach((user) => {
      const userMonth = format(parseISO(user.created_at), "yyyy-MM")
      const monthIndex = monthlyData.findIndex((item) => item.month === userMonth)

      if (monthIndex !== -1) {
        monthlyData[monthIndex].users += 1
      }
    })

    // Calculate cumulative total
    monthlyData.forEach((item, index) => {
      totalUsers += item.users
      monthlyData[index].totalUsers = totalUsers
    })

    return monthlyData
  }

  const chartData = processData()

  return (
    <div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickFormatter={(month) => format(new Date(`${month}-01`), "MMM yyyy")}
              tick={{ fontSize: 12 }}
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip
              labelFormatter={(label) => format(new Date(`${label}-01`), "MMMM yyyy")}
              formatter={(value, name) => [value, name === "users" ? "New Users" : "Total Users"]}
            />
            <Area type="monotone" dataKey="users" stackId="1" stroke="#0088FE" fill="#0088FE" name="New Users" />
            <Area type="monotone" dataKey="totalUsers" stroke="#00C49F" fill="#00C49F" name="Total Users" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-blue-50 p-3 rounded-md">
            <h4 className="text-sm font-medium text-blue-800">Total Users</h4>
            <p className="text-2xl font-bold text-blue-800">
              {chartData.length > 0 ? chartData[chartData.length - 1].totalUsers : 0}
            </p>
          </div>
          <div className="bg-green-50 p-3 rounded-md">
            <h4 className="text-sm font-medium text-green-800">Growth Rate</h4>
            <p className="text-2xl font-bold text-green-800">
              {chartData.length > 1
                ? `${((chartData[chartData.length - 1].users / chartData[chartData.length - 2].totalUsers) * 100).toFixed(1)}%`
                : "0%"}
            </p>
            <p className="text-xs text-green-600">Last month</p>
          </div>
        </div>
      </div>
    </div>
  )
}
