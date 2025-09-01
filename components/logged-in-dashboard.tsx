"use client"

import { useEffect, useState, Suspense } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import {
  Compass,
  Calendar,
  MapPin,
  TrendingUp,
  Clock,
  Users,
  Star,
  ChevronRight,
  CalendarIcon,
  UserPlus,
} from "lucide-react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import HotPlansSection from "@/components/hot-plans-section"
import PlanFeed from "@/components/plan-feed"
import { motion } from "framer-motion"
import RequestsSection from "@/components/requests-section"

export default function LoggedInDashboard({
  userId,
  userName,
  userAvatar,
}: {
  userId: string
  userName: string
  userAvatar?: string | null
}) {
  const [upcomingPlans, setUpcomingPlans] = useState([])
  const [nearbyPlansCount, setNearbyPlansCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [greeting, setGreeting] = useState("")
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0)
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClientSupabaseClient()
  const [followingCount, setFollowingCount] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [unreadNotifications, setUnreadNotifications] = useState(0)

  // Set time-based greeting
  useEffect(() => {
    const hour = new Date().getHours()
    let newGreeting = ""

    if (hour >= 5 && hour < 12) {
      newGreeting = "Good morning"
    } else if (hour >= 12 && hour < 18) {
      newGreeting = "Good afternoon"
    } else {
      newGreeting = "Good evening"
    }

    setGreeting(newGreeting)
  }, [])

  useEffect(() => {
    async function fetchDashboardData() {
      setIsLoading(true)
      try {
        // Get upcoming plans the user is participating in - FIXED VERSION
        const today = new Date()
        const todayISO = today.toISOString() // Use full ISO string for proper comparison

        const { data: userPlans } = await supabase
          .from("event_participants")
          .select("plan_id, plan:plans(id, title, time, location, category, hotness_score)")
          .eq("user_id", userId)
          .gte("plan(time)", todayISO) // Only get plans with time >= today
          .order("plan(time)", { ascending: true })
          .limit(3)

        setUpcomingPlans(userPlans?.map((item) => item.plan) || [])

        // Get nearby plans count
        const { count: nearbyCount } = await supabase
          .from("plans")
          .select("*", { count: "exact", head: true })
          .eq("verify_status", true)
          .not("canceled_at", "is", null)

        setNearbyPlansCount(nearbyCount || 0)

        // Get following count
        const { count: followingData } = await supabase
          .from("user_follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", userId)

        setFollowingCount(followingData || 0)

        // Get unread messages count
        const { count: messagesCount } = await supabase
          .from("chat_messages")
          .select("*", { count: "exact", head: true })
          .eq("recipient_id", userId)
          .eq("read", false)

        setUnreadMessages(messagesCount || 0)

        // Get unread notifications count
        const { count: notificationsCount } = await supabase
          .from("notifications")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("read", false)

        setUnreadNotifications(notificationsCount || 0)

        // Get pending requests count
        const { data: plans } = await supabase.from("plans").select("id").eq("user_id", userId)

        if (plans && plans.length > 0) {
          const planIds = plans.map((plan) => plan.id)

          const { count: requestsCount } = await supabase
            .from("event_requests")
            .select("*", { count: "exact", head: true })
            .in("plan_id", planIds)
            .eq("status", "pending")

          setPendingRequestsCount(requestsCount || 0)
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    if (userId) {
      fetchDashboardData()
    }
  }, [userId, supabase])

  // Animation variants for staggered loading
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  }

  return (
    <div className="py-6 flex-1 pt-20 lg:pt-0">
      <div className="container mx-auto px-4 md:px-6 overflow-hidden max-w-full">
        {/* Welcome section with time-based greeting */}
        <motion.div
          className="mb-8 flex justify-between items-center"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {greeting}, <span className="text-[#9b7cb0]">{userName}</span>!
            </h1>
            <p className="text-gray-600 mt-1">Here's what's happening around you today.</p>
          </div>
        </motion.div>

        {isLoading ? (
          // Loading state with skeleton UI
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="relative bg-white border-none shadow-sm overflow-hidden">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-gray-100 animate-pulse"></div>
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-gray-100 rounded animate-pulse"></div>
                      <div className="h-6 bg-gray-100 rounded animate-pulse w-1/3"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="h-10 bg-gray-100 rounded animate-pulse w-1/4 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="relative bg-white border-none shadow-sm overflow-hidden">
                  <CardContent className="p-6 h-32 flex items-center justify-center">
                    <div className="w-full h-full bg-gray-100 rounded animate-pulse"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Quick actions */}
            <motion.div
              className="mb-8"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              transition={{ delay: 0.3 }}
            >
              <motion.div className="flex flex-wrap gap-3 px-1 sm:px-0 max-w-[calc(100%-8px)]" variants={itemVariants}>
                <Button
                  className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black flex items-center gap-2 shadow-sm"
                  onClick={() => {
                    console.log("Drop a Plan button clicked")
                    // Dispatch the custom event to open the plan form
                    document.dispatchEvent(new CustomEvent("open-plan-form"))
                  }}
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  Drop a Plan
                </Button>

                <Link href="/explore-map">
                  <Button variant="outline" className="border-gray-200 text-gray-700 flex items-center gap-2 shadow-sm">
                    <Compass className="h-4 w-4" />
                    Explore Map
                  </Button>
                </Link>

                <Link href="/feed">
                  <Button variant="outline" className="border-gray-200 text-gray-700 flex items-center gap-2 shadow-sm">
                    <Users className="h-4 w-4" />
                    Following Feed
                  </Button>
                </Link>
              </motion.div>
            </motion.div>

            {/* Quick stats with improved visual design */}
            <motion.div
              className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
              variants={containerVariants}
              initial="hidden"
              animate="show"
            >
              <motion.div variants={itemVariants}>
                <Card className="relative bg-white border-none shadow-sm hover:shadow transition-shadow overflow-hidden max-w-full">
                  <div className="absolute top-0 left-0 w-1 h-full bg-[#9b7cb0] sm:block hidden"></div>
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-[#f0e6f5] flex items-center justify-center">
                      <MapPin className="h-6 w-6 text-[#9b7cb0]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Nearby Plans</p>
                      <p className="text-2xl font-bold text-gray-900">{nearbyPlansCount}</p>
                      <Link href="/explore-map" className="text-xs text-[#9b7cb0] hover:underline">
                        Explore nearby →
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={itemVariants}>
                <Card className="relative bg-white border-none shadow-sm hover:shadow transition-shadow overflow-hidden max-w-full">
                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 sm:block hidden"></div>
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                      <Users className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Following</p>
                      <p className="text-2xl font-bold text-gray-900">{followingCount}</p>
                      <Link href="/feed" className="text-xs text-blue-600 hover:underline">
                        View feed →
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Replaced Hot Plans with Pending Requests */}
              <motion.div variants={itemVariants}>
                <Card className="relative bg-white border-none shadow-sm hover:shadow transition-shadow overflow-hidden max-w-full">
                  <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 sm:block hidden"></div>
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                      <UserPlus className="h-6 w-6 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Pending Requests</p>
                      <p className="text-2xl font-bold text-gray-900">{pendingRequestsCount}</p>
                      <Link href="/inbox?tab=requests" className="text-xs text-amber-600 hover:underline">
                        View requests →
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>

            {/* Pending Requests Section */}
            {pendingRequestsCount > 0 && (
              <motion.div
                className="mb-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-amber-600" />
                    Pending Plan Requests
                  </h2>
                  <div className="overflow-hidden">
                    <Link
                      href="/inbox?tab=requests"
                      className="text-sm text-amber-600 hover:underline flex items-center shrink-0 px-1"
                    >
                      View all <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
                <RequestsSection userId={userId} />
              </motion.div>
            )}

            {/* Your upcoming plans */}
            <motion.div className="mb-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-[#9b7cb0]" />
                  Your Upcoming Plans
                </h2>
                <div className="overflow-hidden">
                  <Link
                    href="/my-plans"
                    className="text-sm text-[#9b7cb0] hover:underline flex items-center shrink-0 px-1"
                  >
                    View all <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {upcomingPlans.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcomingPlans.map((plan) => (
                    <Card
                      key={plan.id}
                      className="relative bg-white border-none shadow-sm hover:shadow-md transition-all overflow-hidden max-w-full"
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <Calendar className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="font-medium text-gray-900 truncate max-w-[200px]">{plan.title}</h3>
                            <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                              <Clock className="h-3 w-3" />
                              <span className="truncate max-w-[200px]">
                                {new Date(plan.time).toLocaleDateString()} at{" "}
                                {new Date(plan.time).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate max-w-[200px]">{plan.location}</span>
                            </div>
                            {plan.hotness_score > 50 && (
                              <div className="mt-2">
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                  <Star className="h-3 w-3 mr-1" /> Hot Plan
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {upcomingPlans.length < 3 && (
                    <Card className="relative bg-white border-dashed border-2 border-gray-200 shadow-none hover:border-[#9b7cb0] transition-colors overflow-hidden">
                      <CardContent className="p-4 flex items-center justify-center h-full">
                        <Button
                          variant="ghost"
                          className="text-gray-500 hover:text-[#9b7cb0] flex flex-col items-center gap-2 h-auto py-8"
                          onClick={() => {
                            console.log("Create a new plan button clicked")
                            document.dispatchEvent(new CustomEvent("open-plan-form"))
                          }}
                        >
                          <svg
                            className="h-8 w-8"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                          </svg>
                          <span>Create a new plan</span>
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <Card className="bg-white shadow-sm">
                  <CardContent className="p-6 flex flex-col items-center justify-center text-center">
                    <div className="bg-gray-50 rounded-full p-4 mb-4">
                      <Calendar className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Upcoming Plans</h3>
                    <p className="text-gray-500 mb-4">You don't have any upcoming plans scheduled yet.</p>
                    <Button
                      className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black"
                      onClick={() => document.dispatchEvent(new CustomEvent("open-plan-form"))}
                    >
                      <svg
                        className="h-4 w-4 mr-2"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                      Create a Plan
                    </Button>
                  </CardContent>
                </Card>
              )}
            </motion.div>

            {/* Hot plans section */}
            <motion.div className="mb-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#9b7cb0]" />
                Hot Plans
              </h2>
              <HotPlansSection initialWeeklyPlans={[]} initialDailyPlans={[]} initialMonthlyPlans={[]} />
            </motion.div>

            {/* Live plans feed */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#9b7cb0]" />
                Discover New Plans
              </h2>
              <Suspense
                fallback={
                  <div className="flex justify-center p-10 bg-white rounded-lg border border-gray-200 shadow-sm">
                    <div className="animate-spin h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full"></div>
                  </div>
                }
              >
                <PlanFeed />
              </Suspense>
            </motion.div>
          </>
        )}
      </div>
    </div>
  )
}
