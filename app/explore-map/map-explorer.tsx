"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Loader2, MapPin, RefreshCw, ChevronLeft, Filter, Info, X } from "lucide-react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import type { Plan } from "@/lib/types"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { useInterval } from "@/hooks/use-interval"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import dynamic from "next/dynamic"
import MapFallback from "./map-fallback"

// Try to load different map components based on availability
const MapComponent = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => <MapFallback />,
})

export default function MapExplorer() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showLegend, setShowLegend] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const router = useRouter()

  // Fetch plans with location data
  const fetchPlans = async () => {
    try {
      setIsRefreshing(true)
      const supabase = createClientSupabaseClient()

      // Build query
      let query = supabase
        .from("plans")
        .select("*")
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .eq("verify_status", true)
        .is("canceled_at", null)

      // Add category filter if selected
      if (selectedCategory) {
        query = query.eq("category", selectedCategory)
      }

      // Execute query with ordering
      const { data, error } = await query.order("created_at", { ascending: false })

      if (error) throw error

      setPlans(data as Plan[])
      setLastUpdated(new Date())
      setError(null)
    } catch (err) {
      console.error("Error fetching plans:", err)
      setError("Failed to load plans. Please try again.")
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  // Initial data fetch
  useEffect(() => {
    fetchPlans()
  }, [selectedCategory])

  // Set up auto-refresh every 60 seconds
  useInterval(() => {
    fetchPlans()
  }, 60000)

  // Handle plan click
  const handlePlanClick = (plan: Plan) => {
    setSelectedPlan(plan)
  }

  // Handle manual refresh
  const handleRefresh = () => {
    fetchPlans()
  }

  // Count plans by category
  const categoryCount: Record<string, number> = {}
  plans.forEach((plan) => {
    const category = normalizeCategory(plan.category)
    categoryCount[category] = (categoryCount[category] || 0) + 1
  })

  // Helper function to normalize category names
  function normalizeCategory(category: string | null): string {
    if (!category) return "Other"

    const categoryMap: Record<string, string> = {
      food: "Food",
      "food & drink": "Food",
      dining: "Food",
      sports: "Sports",
      sport: "Sports",
      athletic: "Sports",
      fitness: "Sports",
      entertainment: "Entertainment",
      music: "Entertainment",
      concert: "Entertainment",
      movie: "Entertainment",
      theater: "Entertainment",
      social: "Social",
      party: "Social",
      gathering: "Social",
      meetup: "Social",
      education: "Education",
      learning: "Education",
      study: "Education",
      workshop: "Education",
      seminar: "Education",
      business: "Business",
      work: "Business",
      networking: "Business",
      professional: "Business",
      travel: "Travel",
      trip: "Travel",
      adventure: "Travel",
      tourism: "Travel",
      "video games": "Video Games",
      gaming: "Video Games",
      games: "Video Games",
      esports: "Video Games",
      outdoors: "Outdoors",
      hiking: "Outdoors",
      camping: "Outdoors",
      nature: "Outdoors",
      arts: "Arts & Culture",
      culture: "Arts & Culture",
      art: "Arts & Culture",
      exhibition: "Arts & Culture",
      museum: "Arts & Culture",
      nightlife: "Nightlife",
      club: "Nightlife",
      bar: "Nightlife",
      wellness: "Health & Wellness",
      health: "Health & Wellness",
      yoga: "Health & Wellness",
      meditation: "Health & Wellness",
      technology: "Technology",
      tech: "Technology",
      coding: "Technology",
      community: "Community",
      volunteer: "Community",
      charity: "Community",
    }

    const lowerCategory = category.toLowerCase()
    return categoryMap[lowerCategory] || "Other"
  }

  // Get category-specific styling
  const getCategoryStyle = (category: string) => {
    const normalizedCategory = normalizeCategory(category)

    const styleMap: Record<string, { color: string; emoji: string }> = {
      Food: { color: "#F59E0B", emoji: "🍔" }, // amber-500
      Sports: { color: "#3B82F6", emoji: "🏀" }, // blue-500
      Entertainment: { color: "#EC4899", emoji: "🎵" }, // pink-500
      Social: { color: "#10B981", emoji: "🎉" }, // green-500
      Education: { color: "#6366F1", emoji: "📚" }, // indigo-500
      Business: { color: "#64748B", emoji: "💼" }, // slate-500
      Travel: { color: "#10B981", emoji: "✈️" }, // emerald-500
      "Video Games": { color: "#06B6D4", emoji: "🎮" }, // cyan-500
      Outdoors: { color: "#84CC16", emoji: "🏞️" }, // lime-500
      "Arts & Culture": { color: "#F43F5E", emoji: "🎨" }, // rose-500
      Nightlife: { color: "#0EA5E9", emoji: "🌃" }, // sky-500
      "Health & Wellness": { color: "#14B8A6", emoji: "🧘" }, // teal-500
      Technology: { color: "#2563EB", emoji: "💻" }, // blue-600
      Community: { color: "#F97316", emoji: "👥" }, // orange-500
      Other: { color: "#9CA3AF", emoji: "📌" }, // gray-400
    }

    return styleMap[normalizedCategory] || { color: "#9CA3AF", emoji: "📌" }
  }

  return (
    <div className="h-full w-full relative">
      {/* Filter Button */}
      <div className="absolute top-4 right-4 z-50">
        <Popover open={showFilters} onOpenChange={setShowFilters}>
          <PopoverTrigger asChild>
            <Button
              variant="default"
              size="icon"
              className="bg-white text-purple-700 hover:bg-purple-50 shadow-lg h-10 w-10 rounded-full"
            >
              <Filter className="h-5 w-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="end">
            <div className="p-4 bg-white rounded-lg shadow-lg">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-medium text-gray-900">Filter by Category</h3>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowFilters(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto">
                <Button
                  key="all"
                  variant={selectedCategory === null ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSelectedCategory(null)
                    setShowFilters(false)
                  }}
                  className={`
                    ${selectedCategory === null ? "bg-purple-600 hover:bg-purple-700 text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}
                    rounded-lg flex items-center justify-center h-10 whitespace-nowrap
                  `}
                >
                  <span className="mr-1">🌟</span> All ({plans.length})
                </Button>

                {Object.entries(categoryCount)
                  .filter(([category]) => category !== "Other") // Show Other at the end
                  .sort(([a], [b]) => a.localeCompare(b))
                  .concat(categoryCount["Other"] ? [["Other", categoryCount["Other"]]] : [])
                  .map(([category, count]) => {
                    const style = getCategoryStyle(category)
                    return (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setSelectedCategory(category)
                          setShowFilters(false)
                        }}
                        className={`
                          ${selectedCategory === category ? "bg-purple-600 hover:bg-purple-700 text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}
                          rounded-lg flex items-center justify-center h-10 whitespace-nowrap
                        `}
                      >
                        <span className="mr-1">{style.emoji}</span> {category} ({count})
                      </Button>
                    )
                  })}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Map Container */}
      <div
        className="h-full w-full overflow-hidden"
        style={{
          borderRadius: "16px",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        }}
      >
        {loading ? (
          <div className="h-full w-full flex flex-col items-center justify-center bg-gray-100 rounded-2xl">
            <div className="relative">
              <Loader2 className="h-16 w-16 text-purple-600 animate-spin mb-4" />
              <div className="absolute inset-0 h-16 w-16 rounded-full bg-purple-600 opacity-20 animate-ping"></div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Loading map...</h3>
            <p className="text-gray-500 text-center max-w-xs">Preparing your interactive map experience</p>
          </div>
        ) : (
          <MapComponent plans={plans} onPlanClick={handlePlanClick} />
        )}
      </div>

      {/* Map Controls */}
      <div className="absolute top-4 left-4 z-50 flex flex-col gap-2">
        <Button
          onClick={() => router.push("/explore")}
          variant="default"
          size="sm"
          className="bg-white text-purple-700 hover:bg-purple-50 shadow-lg transition-all duration-200 hover:shadow-xl rounded-full"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-24 right-4 z-50 flex flex-col gap-2">
        <Button
          onClick={handleRefresh}
          variant="default"
          size="icon"
          className="bg-white text-purple-700 hover:bg-purple-50 shadow-lg transition-all duration-200 hover:shadow-xl h-12 w-12 rounded-full"
          disabled={isRefreshing}
        >
          {isRefreshing ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
        </Button>

        <Popover open={showLegend} onOpenChange={setShowLegend}>
          <PopoverTrigger asChild>
            <Button
              variant="default"
              size="icon"
              className="bg-white text-purple-700 hover:bg-purple-50 shadow-lg h-12 w-12 rounded-full"
            >
              <Info className="h-5 w-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0" align="end">
            <div className="p-4 bg-white rounded-lg shadow-lg">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-medium text-gray-900">Map Legend</h3>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowLegend(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-purple-300 border-2 border-white flex items-center justify-center">
                    <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
                  </div>
                  <span className="text-sm">Your Location</span>
                </div>
                {Object.entries(getCategoryStyleMap()).map(([category, style]) => (
                  <div key={category} className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: style.color, opacity: 0.8 }}
                    ></div>
                    <span className="text-sm">
                      {style.emoji} {category}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Location Button */}
      <div className="absolute bottom-4 right-4 z-50">
        <Button
          onClick={() => {}}
          variant="default"
          size="icon"
          className="bg-purple-600 hover:bg-purple-700 text-white h-14 w-14 rounded-full shadow-lg transition-all duration-200 hover:shadow-xl"
        >
          <MapPin className="h-6 w-6" />
        </Button>
      </div>

      {/* Status Bar */}
      <div className="absolute bottom-4 left-4 z-50 bg-white/95 backdrop-blur-md px-4 py-2 rounded-xl shadow-xl text-sm border border-gray-100">
        <p className="text-gray-700">
          {plans.length} plans available • Last updated: {lastUpdated.toLocaleTimeString()}
          {selectedCategory && ` • Filtered by: ${selectedCategory}`}
        </p>
      </div>

      {/* Plan Detail Dialog */}
      {selectedPlan && (
        <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}
    </div>
  )
}

// Helper function to get all category styles for the legend
function getCategoryStyleMap() {
  return {
    Food: { color: "#F59E0B", emoji: "🍔" }, // amber-500
    Sports: { color: "#3B82F6", emoji: "🏀" }, // blue-500
    Entertainment: { color: "#EC4899", emoji: "🎵" }, // pink-500
    Social: { color: "#10B981", emoji: "🎉" }, // green-500
    Education: { color: "#6366F1", emoji: "📚" }, // indigo-500
    Business: { color: "#64748B", emoji: "💼" }, // slate-500
    Travel: { color: "#10B981", emoji: "✈️" }, // emerald-500
    "Video Games": { color: "#06B6D4", emoji: "🎮" }, // cyan-500
    Outdoors: { color: "#84CC16", emoji: "🏞️" }, // lime-500
    "Arts & Culture": { color: "#F43F5E", emoji: "🎨" }, // rose-500
    Nightlife: { color: "#0EA5E9", emoji: "🌃" }, // sky-500
    "Health & Wellness": { color: "#14B8A6", emoji: "🧘" }, // teal-500
    Technology: { color: "#2563EB", emoji: "💻" }, // blue-600
    Community: { color: "#F97316", emoji: "👥" }, // orange-500
    Other: { color: "#9CA3AF", emoji: "📌" }, // gray-400
  }
}
