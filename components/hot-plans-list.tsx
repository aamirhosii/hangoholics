"use client"

import { useEffect, useState } from "react"
import { parseISO, format } from "date-fns"
import { CalendarIcon, MapPinIcon, UserIcon, Flame, UsersIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import PlanDetailDialog from "./plan-detail-dialog"
import { HotPlanBadge } from "./ui/hot-plan-badge"
import type { Plan } from "@/lib/types"
import { getHotPlansClient } from "@/actions/client-analytics-actions"

interface HotPlansListProps {
  period: "daily" | "weekly" | "monthly"
  limit?: number
}

export default function HotPlansList({ period = "weekly", limit = 12 }: HotPlansListProps) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoading(true)
        const result = await getHotPlansClient(period, limit)

        if (result.error) {
          setError(result.error)
        } else {
          setPlans(result.plans || [])
        }
      } catch (err) {
        console.error(`Error fetching ${period} hot plans:`, err)
        setError(`Failed to load trending plans`)
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [period, limit])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array(limit || 6)
          .fill(0)
          .map((_, i) => (
            <div key={i} className="bg-gray-100 animate-pulse rounded-xl h-64"></div>
          ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 bg-red-50 rounded-xl text-center">
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  if (plans.length === 0) {
    return (
      <div className="p-8 bg-gray-50 rounded-xl text-center">
        <Flame className="h-12 w-12 text-gray-300 mx-auto mb-3" />
        <h3 className="text-xl font-medium text-gray-700 mb-2">No trending plans yet</h3>
        <p className="text-gray-500 mb-4">Be the first to create a popular plan!</p>
        <Button className="bg-blue-700 hover:bg-blue-800 text-white">Create a Plan</Button>
      </div>
    )
  }

  // Format date and time
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date specified"
      const date = parseISO(dateString)
      return format(date, "EEE, MMM d • h:mm a")
    } catch (error) {
      return "Invalid date"
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-full overflow-hidden">
        {plans.map((plan) => {
          // Get category-specific styling
          const getCategoryStyle = (category: string) => {
            const lowerCategory = (category || "").toLowerCase()
            if (lowerCategory === "food") return { color: "amber", emoji: "🍔" }
            if (lowerCategory === "sports") return { color: "blue", emoji: "🏀" }
            if (lowerCategory === "entertainment") return { color: "pink", emoji: "🎵" }
            if (lowerCategory === "social") return { color: "green", emoji: "🎉" }
            if (lowerCategory === "education") return { color: "indigo", emoji: "📚" }
            if (lowerCategory === "business") return { color: "slate", emoji: "💼" }
            if (lowerCategory === "travel") return { color: "emerald", emoji: "✈️" }
            if (lowerCategory === "video games") return { color: "purple", emoji: "🎮" }
            return { color: "blue", emoji: "📌" }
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

          // Get the appropriate hotness score based on the period
          const hotnessScore =
            period === "daily"
              ? plan.daily_hotness_score
              : period === "monthly"
                ? plan.monthly_hotness_score
                : plan.weekly_hotness_score || plan.hotness_score

          return (
            <div
              key={plan.id}
              className={`rounded-xl border shadow-sm hover:shadow-md transition-all h-full flex flex-col cursor-pointer ${colorClass} card-mobile-friendly w-full max-w-full box-border`}
              onClick={() => setSelectedPlan(plan)}
            >
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{style.emoji}</span>
                  <h3 className="font-semibold text-gray-800 truncate">{plan.title}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="outline" className={`${badgeClass} rounded-full text-xs`}>
                    {plan.category || "Other"}
                  </Badge>
                  <HotPlanBadge score={hotnessScore} showTooltip={true} threshold={1} showScore={true} />
                </div>
              </div>

              <div className="p-4 flex-grow">
                {plan.description && <p className="text-gray-600 text-sm mb-4 line-clamp-2">{plan.description}</p>}

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <CalendarIcon className="h-4 w-4 flex-shrink-0" />
                    <span>{formatEventDate(plan.time)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPinIcon className="h-4 w-4 flex-shrink-0" />
                    <span className="break-words text-sm">{plan.location}</span>
                  </div>
                  {plan.max_participants && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <UsersIcon className="h-4 w-4 flex-shrink-0" />
                      <span>Max: {plan.max_participants}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 text-xs text-gray-500 p-4 border-t border-gray-100 bg-gray-50/50 rounded-b-xl mt-auto">
                <div className="flex items-center gap-1">
                  <UserIcon className="h-3 w-3 text-gray-400" />
                  <span className="truncate">
                    {plan.username ? `@${plan.username}` : plan.user_name || "Anonymous"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Flame className="h-3 w-3 text-orange-400" />
                  <span>{Math.round(hotnessScore * 10) / 10} points</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
    </>
  )
}
