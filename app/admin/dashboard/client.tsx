"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Users, Calendar, Clock, TrendingUp, Eye, ArrowRight, ArrowUpRight, CheckSquare } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface DashboardClientProps {
  totalUsers: number
  totalPlans: number
  pendingPlans: any[]
  recentUsers: any[]
  pendingCount: number
}

export default function DashboardClient({
  totalUsers,
  totalPlans,
  pendingPlans,
  recentUsers,
  pendingCount,
}: DashboardClientProps) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener("resize", checkMobile)

    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  // Stats for the dashboard
  const stats = [
    {
      name: "Users",
      value: totalUsers,
      icon: Users,
      change: "+12%",
      color: "bg-blue-500",
      href: "/admin/users",
    },
    {
      name: "Plans",
      value: totalPlans,
      icon: Calendar,
      change: "+5%",
      color: "bg-purple-500",
      href: "/admin/plans",
    },
    {
      name: "Pending",
      value: pendingCount,
      icon: Clock,
      change: "-2%",
      color: "bg-amber-500",
      href: "/admin/approvals",
    },
    {
      name: "Views",
      value: 1254,
      icon: Eye,
      change: "+18%",
      color: "bg-green-500",
      href: "/admin/analytics",
    },
  ]

  return (
    <div className="space-y-6 w-full">
      {/* Mobile Welcome Section */}
      <div className="md:hidden pt-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, Admin</p>
      </div>

      {/* Desktop Title - Hidden on mobile */}
      <div className="hidden md:block">
        <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Overview of your platform's performance and activity.</p>
      </div>

      {/* Stats Cards */}
      <div className={`grid gap-4 ${isMobile ? "grid-cols-2" : "md:grid-cols-4"}`}>
        {stats.map((stat) => (
          <Link href={stat.href} key={stat.name} className="w-full">
            <Card className="overflow-hidden border-none shadow-sm hover:shadow transition-shadow w-full">
              <CardContent className="p-0">
                <div className="flex flex-col h-full">
                  <div className={`${stat.color} h-1 w-full`}></div>
                  <div className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                        <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
                      </div>
                      <div className={`p-2 rounded-full ${stat.color} bg-opacity-10`}>
                        <stat.icon className={`h-5 w-5 ${stat.color.replace("bg-", "text-")}`} />
                      </div>
                    </div>
                    <div className="mt-3 flex items-center text-xs font-medium">
                      <span
                        className={`flex items-center ${
                          stat.change.startsWith("+") ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {stat.change.startsWith("+") ? (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        ) : (
                          <ArrowRight className="h-3 w-3 mr-1" />
                        )}
                        {stat.change}
                      </span>
                      <span className="text-gray-500 ml-1">from last month</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Pending Approvals Section */}
      <div className="w-full">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-semibold">Pending Approvals</h2>
          <Link href="/admin/approvals" className="text-sm text-purple-600 flex items-center">
            View all
            <ArrowRight className="h-3 w-3 ml-1" />
          </Link>
        </div>

        <div className="space-y-3 w-full">
          {pendingPlans.length === 0 ? (
            <Card className="border-none shadow-sm w-full">
              <CardContent className="p-4 text-center text-gray-500">No pending approvals</CardContent>
            </Card>
          ) : (
            pendingPlans.slice(0, 3).map((plan) => (
              <Link href={`/admin/plans/${plan.id}`} key={plan.id} className="block w-full">
                <Card className="border-none shadow-sm hover:shadow transition-shadow w-full">
                  <CardContent className="p-4">
                    <div className="flex justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">{plan.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {plan.time ? format(new Date(plan.time), "MMM d, h:mm a") : "No date"}
                        </p>
                      </div>
                      <Badge className="bg-amber-100 text-amber-800 self-start ml-2 whitespace-nowrap">Pending</Badge>
                    </div>
                    <div className="mt-3 flex items-center">
                      <Avatar className="h-6 w-6 mr-2 flex-shrink-0">
                        <AvatarFallback className="text-xs bg-purple-100 text-purple-700">
                          {(plan.users?.name || "U").charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-gray-600 truncate">{plan.users?.name || "Unknown"}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Recent Users Section */}
      <div className="w-full">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-semibold">Recent Users</h2>
          <Link href="/admin/users" className="text-sm text-purple-600 flex items-center">
            View all
            <ArrowRight className="h-3 w-3 ml-1" />
          </Link>
        </div>

        <div className="space-y-3 w-full">
          {recentUsers.length === 0 ? (
            <Card className="border-none shadow-sm w-full">
              <CardContent className="p-4 text-center text-gray-500">No recent users</CardContent>
            </Card>
          ) : (
            recentUsers.slice(0, 3).map((user) => (
              <Link href={`/admin/users/${user.id}`} key={user.id} className="block w-full">
                <Card className="border-none shadow-sm hover:shadow transition-shadow w-full">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center flex-1 min-w-0">
                        <Avatar className="h-10 w-10 mr-3 flex-shrink-0">
                          <AvatarFallback className="bg-blue-100 text-blue-700">
                            {(user.name || "U").charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-gray-900 truncate">{user.name || "N/A"}</h3>
                          <p className="text-sm text-gray-500 truncate">{user.email}</p>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-gray-400 flex-shrink-0 ml-2" />
                    </div>
                    <div className="mt-2 text-xs text-gray-500">
                      Joined {user.created_at ? format(new Date(user.created_at), "MMM d, yyyy") : "N/A"}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Quick Actions Section - Mobile Only */}
      <div className="md:hidden pb-4 w-full">
        <h2 className="text-lg font-semibold mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-3 w-full">
          <Button
            className="h-auto py-3 bg-purple-600 hover:bg-purple-700 w-full"
            onClick={() => (window.location.href = "/admin/approvals")}
          >
            <div className="flex flex-col items-center">
              <CheckSquare className="h-5 w-5 mb-1" />
              <span>Review Plans</span>
            </div>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-3 w-full"
            onClick={() => (window.location.href = "/admin/users")}
          >
            <div className="flex flex-col items-center">
              <Users className="h-5 w-5 mb-1" />
              <span>Manage Users</span>
            </div>
          </Button>
        </div>
      </div>
    </div>
  )
}
