"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { parseISO, format, formatDistanceToNow, isAfter, addHours } from "date-fns"
import { CalendarIcon, MapPinIcon, Flame, UsersIcon, Eye, Clock, Heart, Share2, Bookmark, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import PlanDetailDialog from "./plan-detail-dialog"
import { HotPlanBadge } from "./ui/hot-plan-badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { Plan } from "@/lib/types"
import { getHotPlansClient, recordClientPlanInteraction } from "@/actions/client-analytics-actions"
import { sharePlan } from "@/utils/share-utils"
import { toast } from "@/components/ui/use-toast"
import { motion } from "framer-motion"

interface ImprovedHotPlansListProps {
  period: "daily" | "weekly" | "monthly"
  limit?: number
  isLoggedIn?: boolean
}

export default function ImprovedHotPlansList({
  period = "weekly",
  limit = 12,
  isLoggedIn = true, // Default to true since we're checking server-side
}: ImprovedHotPlansListProps) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)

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

  const handlePlanClick = async (plan: Plan) => {
    setSelectedPlan(plan)

    // Record the interaction
    try {
      const result = await recordClientPlanInteraction(plan.id, "click", sessionId || undefined)
      if (result.sessionId) {
        setSessionId(result.sessionId)
      }
    } catch (err) {
      console.error("Error recording plan interaction:", err)
    }
  }

  // Function to handle sharing a plan
  const handleSharePlan = async (e: React.MouseEvent, plan: Plan) => {
    e.stopPropagation() // Prevent opening the plan details

    const result = await sharePlan(plan)

    if (result.success) {
      if (result.shared) {
        toast({
          title: "Plan shared successfully",
          description: "The plan has been shared through your device's share functionality.",
        })
      } else if (result.copied) {
        toast({
          title: "Link copied to clipboard",
          description: "You can now paste the link to share this plan.",
        })
      }
    } else {
      toast({
        title: "Failed to share plan",
        description: result.error || "An unknown error occurred.",
        variant: "destructive",
      })
    }
  }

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
        <Button className="bg-orange-500 hover:bg-orange-600 text-white font-medium">Create a Plan</Button>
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

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    try {
      if (!dateString) return ""
      return formatDistanceToNow(parseISO(dateString), { addSuffix: true })
    } catch (error) {
      return ""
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

  // Get category styling
  const getCategoryStyle = (category: string) => {
    const lowerCategory = category?.toLowerCase() || "other"

    if (lowerCategory === "food")
      return {
        color: "amber",
        emoji: "🍔",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-amber-500 to-orange-600",
        lightGradient: "bg-gradient-to-br from-amber-50 to-orange-50/80",
        border: "border-amber-200",
        hoverBorder: "hover:border-amber-300",
        text: "text-amber-700",
        icon: "text-amber-500",
      }
    if (lowerCategory === "sports")
      return {
        color: "blue",
        emoji: "🏀",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-blue-500 to-indigo-600",
        lightGradient: "bg-gradient-to-br from-blue-50 to-indigo-50/80",
        border: "border-blue-200",
        hoverBorder: "hover:border-blue-300",
        text: "text-blue-700",
        icon: "text-blue-500",
      }
    if (lowerCategory === "entertainment")
      return {
        color: "pink",
        emoji: "🎵",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-pink-500 to-rose-600",
        lightGradient: "bg-gradient-to-br from-pink-50 to-rose-50/80",
        border: "border-pink-200",
        hoverBorder: "hover:border-pink-300",
        text: "text-pink-700",
        icon: "text-pink-500",
      }
    if (lowerCategory === "social")
      return {
        color: "green",
        emoji: "🎉",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-green-500 to-emerald-600",
        lightGradient: "bg-gradient-to-br from-green-50 to-emerald-50/80",
        border: "border-green-200",
        hoverBorder: "hover:border-green-300",
        text: "text-green-700",
        icon: "text-green-500",
      }
    if (lowerCategory === "education")
      return {
        color: "indigo",
        emoji: "📚",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-indigo-500 to-purple-600",
        lightGradient: "bg-gradient-to-br from-indigo-50 to-purple-50/80",
        border: "border-indigo-200",
        hoverBorder: "hover:border-indigo-300",
        text: "text-indigo-700",
        icon: "text-indigo-500",
      }
    if (lowerCategory === "business")
      return {
        color: "slate",
        emoji: "💼",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-slate-500 to-gray-600",
        lightGradient: "bg-gradient-to-br from-slate-50 to-gray-50/80",
        border: "border-slate-200",
        hoverBorder: "hover:border-slate-300",
        text: "text-slate-700",
        icon: "text-slate-500",
      }
    if (lowerCategory === "travel")
      return {
        color: "emerald",
        emoji: "✈️",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-emerald-500 to-teal-600",
        lightGradient: "bg-gradient-to-br from-emerald-50 to-teal-50/80",
        border: "border-emerald-200",
        hoverBorder: "hover:border-emerald-300",
        text: "text-emerald-700",
        icon: "text-emerald-500",
      }
    if (lowerCategory === "video games")
      return {
        color: "purple",
        emoji: "🎮",
        emojiSize: "text-3xl",
        gradient: "bg-gradient-to-br from-purple-500 to-violet-600",
        lightGradient: "bg-gradient-to-br from-purple-50 to-violet-50/80",
        border: "border-purple-200",
        hoverBorder: "hover:border-purple-300",
        text: "text-purple-700",
        icon: "text-purple-500",
      }
    return {
      color: "orange",
      emoji: "📌",
      emojiSize: "text-3xl",
      gradient: "bg-gradient-to-br from-orange-500 to-amber-600",
      lightGradient: "bg-gradient-to-br from-orange-50 to-amber-50/80",
      border: "border-orange-200",
      hoverBorder: "hover:border-orange-300",
      text: "text-orange-700",
      icon: "text-orange-500",
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const style = getCategoryStyle(plan.category)

          // Get the appropriate hotness score based on the period
          const hotnessScore =
            period === "daily"
              ? plan.daily_hotness_score
              : period === "monthly"
                ? plan.monthly_hotness_score
                : plan.weekly_hotness_score || plan.hotness_score

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              whileHover={{
                y: -5,
                boxShadow: "0 12px 28px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -6px rgba(0, 0, 0, 0.1)",
              }}
              className={`rounded-xl overflow-hidden border ${style.border} ${style.hoverBorder} transition-all duration-300 h-full flex flex-col cursor-pointer bg-white relative group`}
              onClick={() => handlePlanClick(plan)}
            >
              {/* Card Header with Category Banner and Large Emoji */}
              <div className={`${style.gradient} p-3 text-white relative`}>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className={`${style.emojiSize} mr-2`}>{style.emoji}</span>
                    <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm">
                      {plan.category || "Other"}
                    </Badge>
                  </div>

                  <div className="flex gap-1">
                    {isHappeningSoon(plan.time) && (
                      <Badge className="bg-white/30 text-white border-0">
                        <Clock className="h-3 w-3 mr-1" /> Soon
                      </Badge>
                    )}

                    {/* Hotness Badge */}
                    <HotPlanBadge score={hotnessScore} showTooltip={true} threshold={1} showScore={true} />
                  </div>
                </div>
                <h3 className="text-lg font-bold mt-3 text-white">{plan.title}</h3>
              </div>

              {/* Card Body with Enhanced Layout */}
              <div className="p-4 flex-grow bg-white">
                {plan.description && <p className="text-gray-600 text-sm mb-4 line-clamp-2">{plan.description}</p>}

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3 text-gray-600">
                    <CalendarIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                    <span className="font-medium">{formatEventDate(plan.time)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-gray-600">
                    <MapPinIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                    <span className="truncate">{plan.location.split(",")[0]}</span>
                  </div>
                  {plan.max_participants && (
                    <div className="flex items-center gap-3 text-gray-600">
                      <UsersIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                      <span>
                        Max: <span className="font-medium">{plan.max_participants}</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer with Enhanced Design */}
              <div className={`${style.lightGradient} p-3 border-t border-gray-100 mt-auto`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-7 w-7 border-2 border-white shadow-sm">
                      <AvatarImage src="/generic-user-silhouette.png" alt={plan.user_name || "User"} />
                      <AvatarFallback>{plan.user_name?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-gray-700 font-medium">{plan.user_name || "Anonymous"}</span>
                  </div>
                  <span className="text-xs text-gray-500">{formatRelativeTime(plan.created_at)}</span>
                </div>

                <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-200/50">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-gray-500 text-xs">
                      <Users className="h-3.5 w-3.5" />
                      <span>{plan.participant_count || 1}</span>
                      <span className="mx-1">•</span>
                      <Eye className="h-3.5 w-3.5" />
                      <span>{plan.view_count || 0}</span>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button className="text-gray-400 hover:text-rose-500 transition-colors">
                      <Heart className="h-5 w-5" />
                    </button>
                    <button
                      className="text-gray-400 hover:text-blue-500 transition-colors"
                      onClick={(e) => handleSharePlan(e, plan)}
                    >
                      <Share2 className="h-5 w-5" />
                    </button>
                    <button className="text-gray-400 hover:text-amber-500 transition-colors">
                      <Bookmark className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
    </>
  )
}
