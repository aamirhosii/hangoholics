"use client"

import type React from "react"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Flame, CalendarIcon, MapPin, Users, Eye, Clock, ArrowRight } from "lucide-react"
import { HotPlanBadge } from "@/components/ui/hot-plan-badge"
import PlanDetailDialog from "./plan-detail-dialog"
import { formatDistanceToNow, parseISO, format, isAfter, addHours } from "date-fns"
import type { Plan } from "@/lib/types"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { HotnessLegend } from "@/components/hotness-legend"
import { getClientHotPlans } from "@/actions/client-analytics-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { recordClientPlanInteraction } from "@/actions/client-analytics-actions"
import { supabaseClient } from "@/lib/supabase"

interface HotPlansSectionProps {
  isLoggedIn?: boolean
}

export default function HotPlansSection({
  initialDailyPlans = [],
  initialWeeklyPlans = [],
  initialMonthlyPlans = [],
  isLoggedIn = false,
}: {
  initialDailyPlans?: Plan[]
  initialWeeklyPlans?: Plan[]
  initialMonthlyPlans?: Plan[]
  isLoggedIn?: boolean
}) {
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [activeTab, setActiveTab] = useState<"daily" | "weekly" | "monthly">("weekly")

  // Format date function
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date"
      const date = parseISO(dateString)
      return format(date, "MMM d")
    } catch (error) {
      return "Invalid date"
    }
  }

  return (
    <div className="w-full mx-auto mb-16 px-4 overflow-hidden">
      <div className="flex flex-wrap justify-between items-center mb-6 gap-2 max-w-full">
        <div className="flex items-center gap-3">
          <Flame className="h-8 w-8 text-[#9b7cb0] animate-pulse" />
          <h2 className="text-3xl font-bold text-gray-800 bg-gradient-to-r from-[#9b7cb0] to-[#d5c5e0] bg-clip-text text-transparent">
            Trending Plans
          </h2>
        </div>
        <div className="flex gap-2 items-center">
          <HotnessLegend />
          <div className="overflow-hidden">
            <Link href="/trending">
              <Button
                variant="outline"
                className="text-[#9b7cb0] border-[#e5d5f0] hover:bg-[#f0e6f5] px-3 sm:px-4 shrink-0"
              >
                View All <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Tabs defaultValue="weekly" onValueChange={(value) => setActiveTab(value as any)}>
        <TabsList className="mb-4 bg-gray-100">
          <TabsTrigger value="daily" className="data-[state=active]:bg-[#f0e6f5] data-[state=active]:text-[#9b7cb0]">
            Today
          </TabsTrigger>
          <TabsTrigger value="weekly" className="data-[state=active]:bg-[#f0e6f5] data-[state=active]:text-[#9b7cb0]">
            This Week
          </TabsTrigger>
          <TabsTrigger value="monthly" className="data-[state=active]:bg-[#f0e6f5] data-[state=active]:text-[#9b7cb0]">
            This Month
          </TabsTrigger>
        </TabsList>

        <TabsContent value="daily" className="mt-0">
          <HotPlansGrid
            period="daily"
            initialPlans={initialDailyPlans}
            onSelectPlan={setSelectedPlan}
            isLoggedIn={isLoggedIn}
          />
        </TabsContent>

        <TabsContent value="weekly" className="mt-0">
          <HotPlansGrid
            period="weekly"
            initialPlans={initialWeeklyPlans}
            onSelectPlan={setSelectedPlan}
            isLoggedIn={isLoggedIn}
          />
        </TabsContent>

        <TabsContent value="monthly" className="mt-0">
          <HotPlansGrid
            period="monthly"
            initialPlans={initialMonthlyPlans}
            onSelectPlan={setSelectedPlan}
            isLoggedIn={isLoggedIn}
          />
        </TabsContent>
      </Tabs>

      <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
    </div>
  )
}

// Separate component for the grid of hot plans
function HotPlansGrid({
  period,
  initialPlans = [],
  onSelectPlan,
  isLoggedIn = false,
}: {
  period: "daily" | "weekly" | "monthly"
  initialPlans?: Plan[]
  onSelectPlan: (plan: Plan) => void
  isLoggedIn?: boolean
}) {
  const [hotPlans, setHotPlans] = useState<Plan[]>(initialPlans)
  const [loading, setLoading] = useState(initialPlans.length === 0)
  const [error, setError] = useState<string | null>(null)

  // Format date function
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date"
      const date = parseISO(dateString)
      return format(date, "EEE, MMM d • h:mm a")
    } catch (error) {
      return "Invalid date"
    }
  }

  // Check if event is happening soon (within 24 hours)
  const isHappeningSoon = (dateString: string) => {
    try {
      if (!dateString) return false
      const eventDate = parseISO(dateString)
      const now = new Date()
      return isAfter(eventDate, now) && isAfter(addHours(now, 24), eventDate)
    } catch {
      return false
    }
  }

  // Track plan click
  const handlePlanClick = (planId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    recordClientPlanInteraction(planId, "click")
    const plan = hotPlans.find((p) => p.id === planId)
    if (plan) {
      onSelectPlan(plan)
    }
  }

  // Get category-specific styling
  const getCategoryStyle = (category: string) => {
    const lowerCategory = category?.toLowerCase() || "other"
    // Use a consistent set of emojis but reduce color variations
    if (lowerCategory === "food") return { color: "purple", emoji: "🍔" }
    if (lowerCategory === "sports") return { color: "purple", emoji: "🏀" }
    if (lowerCategory === "entertainment") return { color: "purple", emoji: "🎵" }
    if (lowerCategory === "social") return { color: "purple", emoji: "🎉" }
    if (lowerCategory === "education") return { color: "purple", emoji: "📚" }
    if (lowerCategory === "business") return { color: "purple", emoji: "💼" }
    if (lowerCategory === "travel") return { color: "purple", emoji: "✈️" }
    if (lowerCategory === "video games") return { color: "purple", emoji: "🎮" }
    return { color: "purple", emoji: "📌" }
  }

  useEffect(() => {
    // If we already have initial plans, don't fetch again
    if (initialPlans.length > 0) {
      setHotPlans(initialPlans)
      setLoading(false)
      return
    }

    const fetchHotPlans = async () => {
      try {
        setLoading(true)

        // First try to get hot plans based on hotness score
        const result = await getClientHotPlans(period, 8)

        if (result.error || (result.plans && result.plans.length === 0)) {
          // If no hot plans or error, fall back to plans with good view counts
          const supabase = supabaseClient
          if (!supabase) throw new Error("Supabase client not available")

          const { data: viewedPlans, error: viewError } = await supabase
            .from("plans")
            .select("*, users(name)")
            .eq("canceled_at", null)
            .eq("rejected", false)
            .order("view_count", { ascending: false })
            .limit(8)

          if (viewError) {
            throw viewError
          }

          if (viewedPlans && viewedPlans.length > 0) {
            setHotPlans(viewedPlans)
          } else if (result.plans) {
            setHotPlans(result.plans)
          } else {
            setError("No plans available")
          }
        } else {
          setHotPlans(result.plans || [])
        }
      } catch (err) {
        console.error(`Error fetching ${period} hot plans:`, err)
        setError("Failed to load trending plans")
      } finally {
        setLoading(false)
      }
    }

    fetchHotPlans()
  }, [period, initialPlans])

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="h-64 bg-gray-100 animate-pulse rounded-xl"></div>
        ))}
      </div>
    )
  }

  if (error || hotPlans.length === 0) {
    return (
      <div className="text-center p-8 bg-gray-50 rounded-xl">
        <Flame className="h-10 w-10 text-gray-300 mx-auto mb-2" />
        <p className="text-gray-500">
          {error || `No trending plans for this ${period.slice(0, -2)}. Check back later!`}
        </p>
        {!isLoggedIn && (
          <div className="mt-4">
            <Link href="/auth/signin">
              <Button className="bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white">Sign up to create plans</Button>
            </Link>
          </div>
        )}
      </div>
    )
  }

  // Get the appropriate hotness score based on the period
  const getHotnessScore = (plan: Plan) => {
    return period === "daily"
      ? plan.daily_hotness_score
      : period === "monthly"
        ? plan.monthly_hotness_score
        : plan.weekly_hotness_score || plan.hotness_score
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {hotPlans.map((plan) => {
          const categoryStyle = getCategoryStyle(plan.category)
          const colorClass = "border-[#e5d5f0] hover:border-[#d5c5e0] bg-gradient-to-br from-[#f8f4fa] to-white"

          return (
            <div
              key={plan.id}
              className={`relative rounded-xl border-2 ${colorClass} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer overflow-hidden max-w-full transform-gpu`}
              onClick={(e) => handlePlanClick(plan.id, e)}
            >
              <div className="p-4 flex flex-col h-full">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center">
                    <span className="text-2xl mr-2">{categoryStyle.emoji}</span>
                    <h3 className="font-bold text-gray-800 truncate max-w-[150px]">{plan.title}</h3>
                  </div>
                  <HotPlanBadge
                    score={getHotnessScore(plan) || plan.view_count / 10}
                    className="ml-2"
                    threshold={1}
                    showScore={true}
                  />
                </div>

                <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                  {plan.description || "No description provided"}
                </p>

                <div className="mt-auto space-y-2">
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <CalendarIcon className="h-3 w-3 text-[#9b7cb0]" />
                    <span className="truncate max-w-[80%]">{formatEventDate(plan.time)}</span>
                    {isHappeningSoon(plan.time) && (
                      <Badge className="bg-[#9b7cb0] text-white border-0 px-2 py-0.5 text-[10px] flex items-center gap-1">
                        <Clock className="h-2 w-2" /> Soon
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <MapPin className="h-3 w-3 text-[#9b7cb0]" />
                    <span className="truncate max-w-[80%]">
                      {plan.location?.split(",")[0] || "Location not specified"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500 pt-2 mt-2 border-t border-gray-100">
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      <span>{plan.participant_count || 1}</span>
                      <span className="mx-1">•</span>
                      <Eye className="h-3 w-3" />
                      <span>{plan.view_count || 0}</span>
                    </div>
                    <span className="truncate max-w-[120px]">
                      {plan.time ? formatDistanceToNow(parseISO(plan.time), { addSuffix: true }) : "Time not set"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
