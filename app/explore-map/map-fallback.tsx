"use client"

import { useState } from "react"
import type { Plan } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Loader2, RefreshCw, Map, MapPin, ChevronLeft, Filter } from "lucide-react"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { normalizeCategory } from "@/utils/category-utils"
import { useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { calculateDistance, formatDistance } from "@/utils/distance" // Fixed import
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface MapFallbackProps {
  plans: Plan[]
  loading: boolean
  error: string | null
  isRefreshing: boolean
  lastUpdated: Date
  onRefresh: () => void
  onPlanClick: (plan: Plan) => void
  onToggleView: () => void
  selectedPlan: Plan | null
  onCloseDialog: () => void
  getUserLocation?: () => void // Made optional
}

export default function MapFallback({
  plans,
  loading,
  error,
  isRefreshing,
  lastUpdated,
  onRefresh,
  onPlanClick,
  onToggleView,
  selectedPlan,
  onCloseDialog,
  getUserLocation,
}: MapFallbackProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const router = useRouter()
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)

  // Get all unique categories
  const categories = Array.from(new Set(plans.map((plan) => normalizeCategory(plan.category || "Other"))))

  // Filter plans by category if selected
  const filteredPlans = selectedCategory
    ? plans.filter((plan) => normalizeCategory(plan.category || "Other") === selectedCategory)
    : plans

  // Get user's location if not provided through props
  const handleGetUserLocation = () => {
    if (getUserLocation) {
      getUserLocation()
      return
    }

    if (!navigator.geolocation) {
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
      },
      (error) => {
        console.error("Error getting location:", error)
      },
    )
  }

  // Calculate distance from user if location is available
  const getDistance = (plan: Plan) => {
    if (!userLocation || !plan.latitude || !plan.longitude) return null

    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      Number(plan.latitude),
      Number(plan.longitude),
    )

    return distance
  }

  // Get category color
  const getCategoryColor = (category: string | null) => {
    if (!category) return "#9CA3AF" // gray-400

    const categoryMap: Record<string, string> = {
      Social: "#10B981", // green-500
      Sports: "#3B82F6", // blue-500
      Food: "#F59E0B", // amber-500
      Entertainment: "#EC4899", // pink-500
      Education: "#6366F1", // indigo-500
      Business: "#64748B", // slate-500
      Travel: "#10B981", // emerald-500
      "Video Games": "#06B6D4", // cyan-500
      Outdoors: "#84CC16", // lime-500
      "Arts & Culture": "#F43F5E", // rose-500
      Nightlife: "#0EA5E9", // sky-500
      "Health & Wellness": "#14B8A6", // teal-500
      Technology: "#2563EB", // blue-600
      Community: "#F97316", // orange-500
    }

    return categoryMap[category] || "#9CA3AF" // Default to gray
  }

  // Get category emoji
  const getCategoryEmoji = (category: string | null) => {
    if (!category) return "📌"

    const categoryMap: Record<string, string> = {
      Social: "🎉",
      Sports: "🏀",
      Food: "🍔",
      Entertainment: "🎵",
      Education: "📚",
      Business: "💼",
      Travel: "✈️",
      "Video Games": "🎮",
      Outdoors: "🏞️",
      "Arts & Culture": "🎨",
      Nightlife: "🌃",
      "Health & Wellness": "🧘",
      Technology: "💻",
      Community: "👥",
    }

    return categoryMap[category] || "📌"
  }

  // If location is not set, try to get it
  if (!userLocation) {
    handleGetUserLocation()
  }

  return (
    <div className="h-full w-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-wrap justify-between items-center gap-2 overflow-x-auto min-w-0">
            <div className="flex items-center gap-2">
              <Button
                onClick={() => router.push("/explore")}
                variant="ghost"
                size="sm"
                className="text-gray-700 hover:bg-gray-100"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
              <h1 className="text-xl font-semibold text-gray-900">Explore Plans</h1>
            </div>

            <div className="flex items-center gap-2">
              <Button onClick={onToggleView} variant="outline" size="sm" className="text-gray-700 border-gray-300">
                <Map className="h-4 w-4 mr-1" />
                Map View
              </Button>

              <Button
                onClick={onRefresh}
                variant="outline"
                size="sm"
                className="text-gray-700 border-gray-300"
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-1" />
                )}
                Refresh
              </Button>

              <Button
                onClick={() => setShowFilters(!showFilters)}
                variant={showFilters ? "default" : "outline"}
                size="sm"
                className={showFilters ? "bg-[#CDB4DB] text-white" : "text-gray-700 border-gray-300"}
              >
                <Filter className="h-4 w-4 mr-1" />
                Filter
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      {showFilters && (
        <div className="p-4 bg-white border-b border-gray-200 overflow-x-auto">
          <div className="flex gap-2 hide-scrollbar">
            <Button
              key="all"
              variant={selectedCategory === null ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className={selectedCategory === null ? "bg-purple-600" : ""}
            >
              All ({plans.length})
            </Button>
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={selectedCategory === category ? "bg-purple-600" : ""}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
            <span className="ml-2 text-lg font-medium text-gray-700">Loading plans...</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-red-500">{error}</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-gray-500 mb-4">No plans found in this area.</p>
            <Button variant="outline" onClick={onRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        ) : (
          <>
            {/* Plans List */}
            {!loading && !error && plans.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPlans.map((plan) => {
                  const distance = getDistance(plan)
                  const formattedDistance = distance !== null ? formatDistance(distance) : null
                  const categoryColor = getCategoryColor(plan.category)
                  const categoryEmoji = getCategoryEmoji(plan.category)

                  return (
                    <Card
                      key={plan.id}
                      className="overflow-hidden hover:shadow-md transition-shadow duration-200 cursor-pointer border border-gray-200"
                      onClick={() => onPlanClick(plan)}
                    >
                      <CardContent className="p-0">
                        <div className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-medium text-gray-900 line-clamp-1">{plan.title}</h3>
                            {distance !== null && (
                              <Badge variant="outline" className="ml-2 text-xs whitespace-nowrap">
                                <MapPin className="h-3 w-3 mr-1" />
                                {formattedDistance}
                              </Badge>
                            )}
                          </div>

                          <p className="text-gray-600 text-sm mb-3 line-clamp-1">{plan.location}</p>

                          <div className="flex items-center justify-between mb-3">
                            <Badge
                              className="text-xs"
                              style={{
                                backgroundColor: `${categoryColor}20`,
                                color: categoryColor,
                              }}
                            >
                              {categoryEmoji} {plan.category || "Other"}
                            </Badge>

                            <span className="text-xs text-gray-500">
                              {new Date(plan.time).toLocaleDateString()} at{" "}
                              {new Date(plan.time).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          <div className="flex items-center">
                            <Avatar className="h-6 w-6 mr-2">
                              <AvatarImage src={plan.creator_avatar || ""} />
                              <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                                {plan.creator_name?.charAt(0) || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-gray-700">{plan.creator_name || "Anonymous"}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Status Bar */}
      <div className="p-3 bg-white border-t border-gray-200 text-sm text-gray-500">
        {filteredPlans.length} plans available • Last updated: {lastUpdated.toLocaleTimeString()}
        {selectedCategory && ` • Filtered by: ${selectedCategory}`}
      </div>

      {/* Plan Detail Dialog */}
      {selectedPlan && <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={onCloseDialog} />}
    </div>
  )
}

// Export as named export for compatibility
export { MapFallback }
