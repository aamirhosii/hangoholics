"use client"

import { useEffect, useState } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Calendar, Clock, Users, DollarSign, UserPlus } from "lucide-react"
import Link from "next/link"
import { useInterval } from "@/hooks/use-interval"
import type { Plan } from "@/lib/types"
import { formatDistanceToNow, parseISO, format } from "date-fns"
import PlanDetailDialog from "./plan-detail-dialog"

export default function FollowingFeed() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)

  const fetchPlans = async () => {
    try {
      setLoading(true)
      const supabase = createClientSupabaseClient()

      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError

      if (!userData.user) {
        setPlans([])
        setError("You need to be logged in to see your feed")
        return
      }

      // First, get the IDs of users the current user follows
      const { data: followingData, error: followingError } = await supabase
        .from("user_follows")
        .select("following_id")
        .eq("follower_id", userData.user.id)

      if (followingError) throw followingError

      // If not following anyone, return empty array
      if (!followingData || followingData.length === 0) {
        setPlans([])
        return
      }

      // Extract just the IDs from the following data
      const followingIds = followingData.map((follow) => follow.following_id)

      // Now fetch plans from those users
      const { data: plansData, error: plansError } = await supabase
        .from("plans")
        .select(`
          *,
          users:user_id (
            id,
            name,
            email
          )
        `)
        .in("user_id", followingIds)
        .is("canceled_at", null)
        .order("created_at", { ascending: false })

      if (plansError) throw plansError

      setPlans(plansData || [])
      setError(null)
    } catch (err) {
      console.error("Error fetching following feed:", err)
      setError(`Failed to load feed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setLoading(false)
    }
  }

  // Set up initial fetch
  useEffect(() => {
    fetchPlans()
  }, [])

  // Auto-refresh every 30 seconds
  useInterval(() => {
    fetchPlans()
  }, 30000)

  // Helper function to safely format dates
  const formatDate = (dateString: string) => {
    try {
      if (!dateString) return "Unknown date"
      const date = parseISO(dateString)
      return formatDistanceToNow(date, { addSuffix: true })
    } catch (error) {
      console.error("Error formatting date:", error)
      return "Invalid date"
    }
  }

  // Format date and time separately
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date specified"
      const date = parseISO(dateString)
      return format(date, "EEEE, MMMM d, yyyy")
    } catch (error) {
      console.error("Error formatting event date:", error)
      return "Invalid date"
    }
  }

  const formatEventTime = (dateString: string) => {
    try {
      if (!dateString) return "No time specified"
      const date = parseISO(dateString)
      return format(date, "h:mm a")
    } catch (error) {
      console.error("Error formatting event time:", error)
      return "Invalid time"
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-6 text-center">
          <p className="text-red-600">{error}</p>
          <Button onClick={fetchPlans} className="mt-4 bg-red-600 hover:bg-red-700">
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (plans.length === 0) {
    return (
      <div className="text-center p-10 bg-white rounded-xl border border-gray-200 shadow-md">
        <UserPlus className="h-12 w-12 mx-auto text-purple-200 mb-3" />
        <h3 className="text-lg font-semibold text-gray-700 mb-2">No Plans From People You Follow</h3>
        <p className="text-gray-500 mb-4 max-w-md mx-auto text-sm">
          The people you follow haven't posted any plans yet, or you're not following anyone.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild className="bg-purple-800 hover:bg-purple-900 text-white">
            <Link href="/">Discover Plans</Link>
          </Button>
          <Button asChild variant="outline" className="border-purple-200 text-purple-800 hover:bg-purple-50">
            <Link href="/profile">Find People to Follow</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
        <p className="text-xs text-gray-500">Live feed • Updates automatically</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          // Get category-specific styling
          const getCategoryStyle = (category: string) => {
            const lowerCategory = category?.toLowerCase() || "other"
            if (lowerCategory === "food") return { color: "amber", emoji: "🍔" }
            if (lowerCategory === "sports") return { color: "blue", emoji: "🏀" }
            if (lowerCategory === "entertainment") return { color: "pink", emoji: "🎵" }
            if (lowerCategory === "social") return { color: "green", emoji: "🎉" }
            if (lowerCategory === "education") return { color: "indigo", emoji: "📚" }
            if (lowerCategory === "business") return { color: "slate", emoji: "💼" }
            if (lowerCategory === "travel") return { color: "emerald", emoji: "✈️" }
            if (lowerCategory === "video games") return { color: "purple", emoji: "🎮" }
            return { color: "purple", emoji: "📌" }
          }

          const style = getCategoryStyle(plan.category)
          const colorClass = {
            amber: "bg-white border-amber-200 hover:border-amber-300",
            blue: "bg-white border-blue-200 hover:border-blue-300",
            pink: "bg-white border-pink-200 hover:border-pink-300",
            green: "bg-white border-green-200 hover:border-green-300",
            indigo: "bg-white border-indigo-200 hover:border-indigo-300",
            slate: "bg-white border-slate-200 hover:border-slate-300",
            emerald: "bg-white border-emerald-200 hover:border-emerald-300",
            purple: "bg-white border-purple-200 hover:border-purple-300",
          }[style.color]

          const badgeClass = {
            amber: "bg-amber-100 text-amber-700 border-amber-200",
            blue: "bg-blue-100 text-blue-700 border-blue-200",
            pink: "bg-pink-100 text-pink-700 border-pink-200",
            green: "bg-green-100 text-green-700 border-green-200",
            indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
            slate: "bg-slate-100 text-slate-700 border-slate-200",
            emerald: "bg-emerald-100 text-emerald-700 border-emerald-200",
            purple: "bg-purple-100 text-purple-700 border-purple-200",
          }[style.color]

          const iconClass = {
            amber: "text-amber-500",
            blue: "text-blue-500",
            pink: "text-pink-500",
            green: "text-green-500",
            indigo: "text-indigo-500",
            slate: "text-slate-500",
            emerald: "text-emerald-500",
            purple: "text-purple-500",
          }[style.color]

          return (
            <div
              key={plan.id}
              className={`rounded-xl border shadow-sm hover:shadow-md transition-all duration-300 h-full flex flex-col cursor-pointer transform hover:-translate-y-1 ${colorClass}`}
              onClick={() => setSelectedPlan(plan)}
            >
              <div className="p-4 flex items-center gap-2 border-b border-gray-100">
                <span className="text-xl">{style.emoji}</span>
                <h3 className="text-lg font-semibold text-gray-800 flex-1 truncate">{plan.title}</h3>
                <Badge variant="outline" className={`${badgeClass} rounded-full text-xs`}>
                  {plan.category || "Other"}
                </Badge>
                {plan.hotness_score > 0 && <span className="text-red-500 text-xs">🔥 Hot</span>}
              </div>

              <div className="p-4 flex-grow">
                {plan.description && (
                  <p className="text-gray-600 text-sm mb-4 border-l-2 border-gray-200 pl-3 py-1 line-clamp-2">
                    {plan.description}
                  </p>
                )}

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className={`h-4 w-4 ${iconClass} flex-shrink-0`} />
                    <span>{formatEventDate(plan.time)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Clock className={`h-4 w-4 ${iconClass} flex-shrink-0`} />
                    <span>{formatEventTime(plan.time)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className={`h-4 w-4 ${iconClass} flex-shrink-0`} />
                    <span className="truncate">{plan.location}</span>
                  </div>

                  {/* Cost information */}
                  <div className="flex items-center gap-2 text-gray-600">
                    <DollarSign className={`h-4 w-4 ${iconClass} flex-shrink-0`} />
                    <span>
                      {plan.cost === 0 ? (
                        <span className="text-green-600 font-medium">Free</span>
                      ) : plan.cost ? (
                        `${plan.cost.toFixed(2)}`
                      ) : (
                        "Cost not specified"
                      )}
                    </span>
                  </div>

                  {plan.max_participants && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users className={`h-4 w-4 ${iconClass} flex-shrink-0`} />
                      <span>Max participants: {plan.max_participants}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs text-gray-500 p-4 border-t border-gray-100 bg-gray-50/50 rounded-b-xl">
                <Users className="h-3 w-3 text-gray-400" />
                <span>
                  Posted by {plan.users?.name || plan.user_name || "Anonymous"} {formatDate(plan.created_at)}
                </span>
              </div>
            </div>
          )
        })}
      </div>
      <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
    </div>
  )
}
