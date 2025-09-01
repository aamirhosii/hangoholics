"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import type { Plan } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDistanceToNow, parseISO, format, isAfter, addHours } from "date-fns"
import { CalendarIcon, MapPinIcon, TrendingUp, Star, Award, Flame, Users, Eye, ArrowRight, Clock } from "lucide-react"
import { HotPlanBadge } from "@/components/ui/hot-plan-badge"
import { getSupabaseClient } from "@/lib/supabase-client"
import { recordClientPlanInteraction } from "@/actions/client-analytics-actions"

export default function FeaturedPlansSection() {
  const [featuredPlans, setFeaturedPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchFeaturedPlans() {
      try {
        const supabase = getSupabaseClient()

        // Fetch plans with high hotness scores or that are trending
        const { data, error } = await supabase
          .from("plans")
          .select("*")
          .eq("verify_status", true)
          .gt("hotness_score", 5) // Only plans with significant hotness
          .order("hotness_score", { ascending: false })
          .limit(4) // Increased from 3 to 4 for better grid layout

        if (error) {
          console.error("Error fetching featured plans:", error)
          return
        }

        setFeaturedPlans(data || [])
      } catch (error) {
        console.error("Failed to fetch featured plans:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchFeaturedPlans()
  }, [])

  // Format date for display
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date specified"
      const date = parseISO(dateString)
      return format(date, "EEE, MMM d • h:mm a")
    } catch (error) {
      return "Invalid date"
    }
  }

  // Get time relative to now
  const getRelativeTime = (dateString: string) => {
    try {
      if (!dateString) return ""
      const date = parseISO(dateString)
      return formatDistanceToNow(date, { addSuffix: true })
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

  // Track plan click
  const handlePlanClick = (planId: string) => {
    recordClientPlanInteraction(planId, "click")
  }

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
    return { color: "blue", emoji: "📌" }
  }

  if (loading) {
    return (
      <div className="mb-12">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <Star className="mr-2 h-6 w-6 text-amber-500" />
            Featured Plans
          </h2>
          <Button variant="link" className="text-amber-600 hover:text-amber-700 font-medium">
            View all <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="overflow-hidden border-2 border-amber-200 shadow-md">
              <div className="h-40 bg-gradient-to-r from-amber-100 to-amber-50 animate-pulse"></div>
              <CardContent className="p-3 sm:p-4 md:p-5">
                <Skeleton className="h-6 w-3/4 mb-4" />
                <Skeleton className="h-4 w-1/2 mb-2" />
                <Skeleton className="h-4 w-2/3 mb-4" />
                <div className="flex justify-between items-center mt-4">
                  <Skeleton className="h-8 w-24" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (featuredPlans.length === 0) {
    return null // Don't show the section if there are no featured plans
  }

  return (
    <div className="mb-12">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center">
          <Star className="mr-2 h-6 w-6 text-amber-500" />
          Featured Plans
        </h2>
        <Link href="/explore">
          <Button variant="link" className="text-amber-600 hover:text-amber-700 font-medium">
            View all <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 w-full max-w-full overflow-hidden">
        {featuredPlans.map((plan) => {
          // Determine which icon to use based on hotness score
          let StatusIcon = TrendingUp
          let statusColor = "text-blue-500"
          let statusText = "Trending"

          if (plan.hotness_score && plan.hotness_score > 20) {
            StatusIcon = Flame
            statusColor = "text-orange-500"
            statusText = "Hot"
          } else if (plan.hotness_score && plan.hotness_score > 10) {
            StatusIcon = Award
            statusColor = "text-amber-500"
            statusText = "Popular"
          }

          const categoryStyle = getCategoryStyle(plan.category)
          const colorClass = {
            amber: "border-amber-200 hover:border-amber-300",
            blue: "border-blue-200 hover:border-blue-300",
            pink: "border-pink-200 hover:border-pink-300",
            green: "border-green-200 hover:border-green-300",
            indigo: "border-indigo-200 hover:border-indigo-300",
            slate: "border-slate-200 hover:border-slate-300",
            emerald: "border-emerald-200 hover:border-emerald-300",
            purple: "border-purple-200 hover:border-purple-300",
          }[categoryStyle.color]

          // Generate a category-specific gradient for the image background
          const gradientClass = {
            amber: "bg-gradient-to-r from-amber-500 to-amber-300",
            blue: "bg-gradient-to-r from-blue-500 to-blue-300",
            pink: "bg-gradient-to-r from-pink-500 to-pink-300",
            green: "bg-gradient-to-r from-green-500 to-green-300",
            indigo: "bg-gradient-to-r from-indigo-500 to-indigo-300",
            slate: "bg-gradient-to-r from-slate-500 to-slate-300",
            emerald: "bg-gradient-to-r from-emerald-500 to-emerald-300",
            purple: "bg-gradient-to-r from-purple-500 to-purple-300",
          }[categoryStyle.color]

          return (
            <Link href={`/explore?plan=${plan.id}`} key={plan.id} onClick={() => handlePlanClick(plan.id)}>
              <Card
                className={`overflow-hidden border-2 ${colorClass} shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 h-full flex flex-col card-mobile-friendly`}
              >
                <div className={`h-40 ${gradientClass} relative`}>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-white text-center p-4">
                      <div className="text-4xl mb-2">{categoryStyle.emoji}</div>
                      <h3 className="font-bold text-xl">{plan.category}</h3>
                    </div>
                  </div>
                  <div className="absolute top-2 right-2">
                    <HotPlanBadge score={plan.hotness_score || 0} showScore={true} />
                  </div>
                  {isHappeningSoon(plan.time) && (
                    <div className="absolute top-2 left-2">
                      <Badge className="bg-red-500 text-white border-0 px-2 py-1 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Soon
                      </Badge>
                    </div>
                  )}
                </div>

                <CardContent className="p-3 sm:p-4 md:p-5 flex-grow flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-gray-800 line-clamp-1">{plan.title}</h3>
                    <Badge variant="outline" className={`${statusColor} bg-white border-current`}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {statusText}
                    </Badge>
                  </div>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{plan.description}</p>

                  <div className="space-y-2 text-sm mt-auto">
                    <div className="flex items-center gap-2 text-gray-600">
                      <CalendarIcon className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span>{formatEventDate(plan.time)}</span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPinIcon className="h-4 w-4 text-amber-500 flex-shrink-0" />
                      <span className="truncate">{plan.location}</span>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                      <div className="flex items-center gap-1 text-gray-500 text-xs">
                        <Users className="h-3 w-3" />
                        <span>{plan.participant_count || 1}</span>
                        <span className="mx-1">•</span>
                        <Eye className="h-3 w-3" />
                        <span>{plan.view_count || 0}</span>
                      </div>
                      <div className="text-xs text-gray-500">{getRelativeTime(plan.created_at)}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="mt-6 text-center">
        <Link href="/auth/signin">
          <Button className="bg-amber-500 hover:bg-amber-600 text-white">Sign up to see more plans</Button>
        </Link>
      </div>
    </div>
  )
}
