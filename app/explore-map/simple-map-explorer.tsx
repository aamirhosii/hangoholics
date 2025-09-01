"use client"

import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import type { Plan } from "@/lib/types"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { Button } from "@/components/ui/button"
import { MapPin, Loader2, RefreshCw, List } from "lucide-react"
import { useRouter } from "next/navigation"
import { useInterval } from "@/hooks/use-interval"
import { MapFallback } from "./map-fallback"

export function SimpleMapExplorer() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showListView, setShowListView] = useState(false)
  const [hoveredPlan, setHoveredPlan] = useState<Plan | null>(null)
  const router = useRouter()

  // Fetch plans with location data
  const fetchPlans = async () => {
    try {
      setIsRefreshing(true)
      const supabase = createClientSupabaseClient()

      // Get plans with location data
      const { data, error } = await supabase
        .from("plans")
        .select("*")
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .eq("verify_status", true)
        .is("canceled_at", null)
        .order("created_at", { ascending: false })
        .limit(50)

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
  }, [])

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

  // Toggle between map and list view
  const toggleView = () => {
    setShowListView(!showListView)
  }

  // If in list view mode, show the fallback component
  if (showListView) {
    return (
      <MapFallback
        plans={plans}
        loading={loading}
        error={error}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
        onRefresh={handleRefresh}
        onPlanClick={handlePlanClick}
        onToggleView={toggleView}
        selectedPlan={selectedPlan}
        onCloseDialog={() => setSelectedPlan(null)}
      />
    )
  }

  // Get category color for markers
  const getCategoryColor = (category: string): string => {
    switch (category) {
      case "Social":
        return "#CDB4DB"
      case "Sports":
        return "#16A34A"
      case "Food":
        return "#EAB308"
      case "Entertainment":
        return "#DC2626"
      case "Education":
        return "#3d3641"
      case "Business":
        return "#0891B2"
      case "Travel":
        return "#D97706"
      case "Video Games":
        return "#7C3AED"
      default:
        return "#6B7280"
    }
  }

  // Create fixed positions for the markers
  const fixedPositions = [
    { top: "20%", left: "30%" },
    { top: "20%", left: "70%" },
    { top: "35%", left: "20%" },
    { top: "35%", left: "50%" },
    { top: "35%", left: "80%" },
    { top: "50%", left: "35%" },
    { top: "50%", left: "65%" },
    { top: "65%", left: "20%" },
    { top: "65%", left: "50%" },
    { top: "65%", left: "80%" },
    { top: "80%", left: "30%" },
    { top: "80%", left: "70%" },
  ]

  return (
    <>
      <div className="absolute inset-0 z-0 bg-gray-100">
        {loading ? (
          <div className="h-full w-full flex items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-pink-600" />
          </div>
        ) : (
          <div
            className="h-full w-full relative bg-[#f2efe9] overflow-hidden"
            style={{
              backgroundImage: "url('/placeholder.svg?height=1000&width=1000')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            {/* Grid lines for map */}
            <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={`col-${i}`} className="border-r border-gray-300" />
              ))}
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={`row-${i}`} className="border-b border-gray-300" />
              ))}
            </div>

            {/* Map labels */}
            <div className="absolute top-4 left-4 bg-white/80 px-2 py-1 rounded text-xs text-gray-600">North</div>
            <div className="absolute bottom-4 left-4 bg-white/80 px-2 py-1 rounded text-xs text-gray-600">South</div>
            <div className="absolute top-4 right-4 bg-white/80 px-2 py-1 rounded text-xs text-gray-600">East</div>
            <div className="absolute bottom-4 right-4 bg-white/80 px-2 py-1 rounded text-xs text-gray-600">West</div>

            {/* User location marker */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
              <div className="w-6 h-6 rounded-full bg-pink-600 border-2 border-white shadow-lg flex items-center justify-center">
                <MapPin className="h-3 w-3 text-white" />
              </div>
              <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-white px-2 py-1 rounded text-xs shadow">
                Your location
              </div>
            </div>

            {/* Plan markers with fixed positions */}
            {plans.slice(0, fixedPositions.length).map((plan, index) => {
              const position = fixedPositions[index]
              const categoryColor = getCategoryColor(plan.category)
              const isHovered = hoveredPlan?.id === plan.id

              return (
                <div
                  key={plan.id}
                  className="absolute"
                  style={{
                    top: position.top,
                    left: position.left,
                  }}
                >
                  <div
                    className={`cursor-pointer transition-all duration-200 ${isHovered ? "z-20 scale-110" : "z-10"}`}
                    onClick={() => handlePlanClick(plan)}
                    onMouseEnter={() => setHoveredPlan(plan)}
                    onMouseLeave={() => setHoveredPlan(null)}
                  >
                    <div
                      className="w-5 h-5 rounded-full border-2 border-white shadow-md"
                      style={{ backgroundColor: categoryColor }}
                    />

                    {isHovered && (
                      <div className="absolute top-6 left-0 bg-white rounded-lg shadow-lg p-2 w-48 z-30">
                        <h3 className="font-bold text-sm truncate">{plan.title}</h3>
                        <p className="text-xs text-gray-600 truncate">{plan.location}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(plan.time).toLocaleDateString()} at{" "}
                          {new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Map Controls */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <Button
          onClick={handleRefresh}
          variant="default"
          size="sm"
          className="bg-pink-600 hover:bg-pink-700 text-white shadow-lg"
          disabled={isRefreshing}
        >
          {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
          Refresh
        </Button>

        <Button
          onClick={toggleView}
          variant="outline"
          size="sm"
          className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg"
        >
          <List className="h-4 w-4 mr-2" />
          List View
        </Button>

        <Button
          onClick={() => router.push("/feed")}
          variant="outline"
          size="sm"
          className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg"
        >
          Back to Feed
        </Button>
      </div>

      {/* Location Button */}
      <div className="absolute bottom-4 right-4 z-10">
        <Button
          variant="default"
          size="icon"
          className="bg-pink-600 hover:bg-pink-700 text-white h-12 w-12 rounded-full shadow-lg"
        >
          <MapPin className="h-6 w-6" />
        </Button>
      </div>

      {/* Status Bar */}
      <div className="absolute bottom-4 left-4 z-10 bg-white/90 px-4 py-2 rounded-lg shadow-lg text-sm">
        <p className="text-gray-700">
          {plans.length} plans available • Last updated: {lastUpdated.toLocaleTimeString()}
        </p>
      </div>

      {/* Plan Detail Dialog */}
      {selectedPlan && (
        <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}
    </>
  )
}
