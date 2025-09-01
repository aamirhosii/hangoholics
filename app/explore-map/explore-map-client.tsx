"use client"

import { useState, useEffect } from "react"
import { MapFallback } from "./map-fallback"
import type { Plan } from "@/lib/types"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { Button } from "@/components/ui/button"
import { MapPin, Loader2, RefreshCw, Info, X, ChevronLeft, Filter, Map } from "lucide-react"
import { useInterval } from "@/hooks/use-interval"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import { useRouter } from "next/navigation"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import dynamic from "next/dynamic"
import { calculateDistance } from "@/utils/distance"

// Dynamically import the LeafletMapComponent with no SSR
const LeafletMapComponent = dynamic(() => import("@/components/LeafletMapComponent"), {
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-gray-100">
      <Loader2 className="h-10 w-10 animate-spin text-[#CDB4DB]" />
      <span className="ml-2 text-lg font-medium text-gray-700">Loading map...</span>
    </div>
  ),
  ssr: false,
})

export function ExploreMapClient() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [allPlans, setAllPlans] = useState<Plan[]>([]) // Store all plans for filtering
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mapError, setMapError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({ lat: 37.7749, lng: -122.4194 }) // Default to San Francisco
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showLegend, setShowLegend] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [showDistanceModal, setShowDistanceModal] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [useListView, setUseListView] = useState(false)
  const [distanceFilter, setDistanceFilter] = useState<number | null>(null)
  const [distanceOptions] = useState([1, 5, 10, 25, 50, 100]) // Distance options in miles
  const router = useRouter() // Fixed: useRouter returns an object, not an array
  const [locationWarning, setLocationWarning] = useState<string | null>(null)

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

  // Fetch plans with location data
  const fetchPlans = async () => {
    try {
      setIsRefreshing(true)
      const supabase = createClientSupabaseClient()

      // Build query - fetch all plans with location data
      const query = supabase
        .from("plans")
        .select("*")
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .eq("verify_status", true)
        .is("canceled_at", null)

      // Execute query with ordering
      const { data, error } = await query.order("created_at", { ascending: false })

      if (error) throw error

      // Store all plans for filtering
      setAllPlans(data as Plan[])

      // Apply filters
      applyFilters(data as Plan[])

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

  // Apply filters to plans
  const applyFilters = (plansToFilter: Plan[]) => {
    let filteredPlans = [...plansToFilter]

    // Apply category filter
    if (selectedCategories.length > 0) {
      filteredPlans = filteredPlans.filter((plan) => {
        const normalizedPlanCategory = normalizeCategory(plan.category)
        return selectedCategories.includes(normalizedPlanCategory)
      })
    }

    // Apply distance filter
    if (userLocation && distanceFilter) {
      filteredPlans = filteredPlans.filter((plan) => {
        if (!plan.latitude || !plan.longitude) return false

        const distance = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          Number(plan.latitude),
          Number(plan.longitude),
        )

        return distance <= distanceFilter
      })
    }

    setPlans(filteredPlans)
  }

  // Get user's location with explicit browser permission prompt and better error handling
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.")
      return
    }

    // Show loading state
    setIsRefreshing(true)

    // Check for permissions first if the API is available
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((permissionStatus) => {
          console.log("Geolocation permission status:", permissionStatus.state)

          if (permissionStatus.state === "denied") {
            setIsRefreshing(false)
            setError(
              "Location access was denied. Please enable location services in your browser settings to see plans near you.",
            )
            return
          }

          // If permission is granted or prompt, request the location
          requestLocation()

          // Listen for permission changes
          permissionStatus.onchange = () => {
            console.log("Permission changed to:", permissionStatus.state)
            if (permissionStatus.state === "granted") {
              requestLocation()
            } else if (permissionStatus.state === "denied") {
              setError("Location access was denied. Please enable location services to see plans near you.")
            }
          }
        })
        .catch((err) => {
          console.log("Error checking permissions:", err)
          // Fall back to direct geolocation request if permissions API fails
          requestLocation()
        })
    } else {
      // Permissions API not available, fall back to direct request
      requestLocation()
    }
  }

  // Helper function to actually request the location
  const requestLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Success - we got the location
        const userPos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }
        console.log("Got user location:", userPos, "Accuracy:", position.coords.accuracy)
        setUserLocation(userPos)
        setMapCenter(userPos)
        setIsRefreshing(false)
        setError(null) // Clear any previous errors

        // Check if location is not precise (accuracy > 100 meters)
        if (position.coords.accuracy > 100) {
          setLocationWarning(
            "Your location is approximate. For better results, please switch to mobile or allow precise location.",
          )
        } else {
          setLocationWarning(null)
        }

        // Re-apply filters when location changes
        if (allPlans.length > 0) {
          applyFilters(allPlans)
        }
      },
      (error) => {
        console.log("Geolocation error:", error)
        setIsRefreshing(false)

        // Handle specific error types
        if (error.code === 1) {
          // PERMISSION_DENIED
          setError("Location access was denied. Please enable location services to see plans near you.")
        } else if (error.code === 2) {
          // POSITION_UNAVAILABLE
          setError("Your location could not be determined. Please try again later.")
        } else if (error.code === 3) {
          // TIMEOUT
          setError("Location request timed out. Please try again.")
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    )
  }

  // Initial data fetch and location permission check
  useEffect(() => {
    fetchPlans()

    // Check for permissions and request location
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((result) => {
          console.log("Initial permission state:", result.state)
          if (result.state === "granted" || result.state === "prompt") {
            getUserLocation()
          } else {
            setError("Location permission denied. Enable location services to use the map.")
          }
        })
        .catch(() => {
          // Fallback if permissions API fails
          getUserLocation()
        })
    } else {
      // Fallback for browsers without permissions API
      getUserLocation()
    }
  }, [])

  // Re-apply filters when filter criteria change
  useEffect(() => {
    if (allPlans.length > 0) {
      applyFilters(allPlans)
    }
  }, [selectedCategories, distanceFilter, userLocation])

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
    getUserLocation() // Also refresh the user location
  }

  // Handle category selection
  const handleCategorySelect = (category: string | null) => {
    setSelectedCategories(category ? [category] : [])
    setShowFilters(false)
  }

  // Handle distance filter selection
  const handleDistanceSelect = (distance: number | null) => {
    setDistanceFilter(distance)
    setShowDistanceModal(false)
    applyFilters(allPlans)
  }

  // Toggle category for multi-select
  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((c) => c !== category)
      } else {
        return [...prev, category]
      }
    })
  }

  // Count plans by category
  const categoryCount: Record<string, number> = {}
  allPlans.forEach((plan) => {
    const category = normalizeCategory(plan.category)
    categoryCount[category] = (categoryCount[category] || 0) + 1
  })

  // If using list view or there's a map error, show the fallback component
  if (useListView || mapError) {
    return (
      <MapFallback
        plans={plans}
        loading={loading}
        error={error}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
        onRefresh={handleRefresh}
        onPlanClick={(plan) => setSelectedPlan(plan)}
        onToggleView={() => setUseListView(false)}
        selectedPlan={selectedPlan}
        onCloseDialog={() => setSelectedPlan(null)}
      />
    )
  }

  return (
    <>
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          zIndex: 1, // Lower z-index for the map
          pointerEvents: "auto",
          borderRadius: "16px",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        }}
      >
        {/* Use Leaflet Map */}
        <LeafletMapComponent
          plans={plans}
          userLocation={userLocation}
          onPlanClick={handlePlanClick}
          getCategoryStyle={getCategoryStyle}
          normalizeCategory={normalizeCategory}
          distanceFilter={distanceFilter}
        />
      </div>

      {/* Location Error Message */}
      {error && error.includes("location") && (
        <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-[100] bg-white/95 backdrop-blur-md px-4 py-3 rounded-xl shadow-xl text-sm border border-red-200 max-w-md w-[90%]">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-red-500 flex-shrink-0" />
            <p className="text-gray-700 flex-grow">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="ml-2 text-xs whitespace-nowrap flex-shrink-0"
              onClick={() => {
                setError(null)
                getUserLocation()
              }}
            >
              Try Again
            </Button>
          </div>
        </div>
      )}

      {/* Filter Buttons */}
      <div className="absolute top-4 right-4 z-[100] flex flex-wrap gap-2 max-w-[60%]">
        {/* Category Filter Button */}
        <Button
          variant="default"
          size="sm"
          className="bg-white/80 backdrop-blur-md text-gray-700 hover:bg-[#F5EFFA] shadow-lg rounded-full"
          onClick={() => setShowCategoryModal(true)}
        >
          <Filter className="h-4 w-4 mr-2 text-[#CDB4DB]" />
          <span className="truncate">
            {selectedCategories.length > 0 ? `${selectedCategories.length} Categories` : "All Categories"}
          </span>
        </Button>

        {/* Distance Filter - Only show if user location is available */}
        {userLocation && (
          <Button
            variant="default"
            size="sm"
            className="bg-white/80 backdrop-blur-md text-gray-700 hover:bg-[#F5EFFA] shadow-lg rounded-full"
            onClick={() => setShowDistanceModal(true)}
          >
            <MapPin className="h-4 w-4 mr-2 text-[#CDB4DB]" />
            <span className="truncate">{distanceFilter ? `Within ${distanceFilter} miles` : "Any Distance"}</span>
          </Button>
        )}
      </div>

      {/* Category Filter Modal - Separate from Popover for better visibility */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-[200]">
          <div className="bg-white/95 backdrop-blur-md rounded-lg shadow-xl w-[90%] max-w-md max-h-[80vh] overflow-auto">
            <div className="p-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Filter by Category</h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedCategories([])
                      applyFilters(allPlans)
                    }}
                  >
                    Clear All
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowCategoryModal(false)}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Horizontal scrollable category chips */}
              <div className="flex overflow-x-auto space-x-2 py-2 mb-4 hide-scrollbar">
                {Object.entries(categoryCount)
                  .filter(([category]) => category !== "Other")
                  .sort(([a], [b]) => a.localeCompare(b))
                  .concat(categoryCount["Other"] ? [["Other", categoryCount["Other"]]] : [])
                  .map(([category, count]) => {
                    const style = getCategoryStyle(category)
                    const isSelected = selectedCategories.includes(category)

                    return (
                      <button
                        key={category}
                        className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap flex items-center gap-1 transition-colors ${
                          isSelected ? "bg-[#CDB4DB] text-white" : "bg-[#f5e9ff] text-[#9b7cb0] hover:bg-[#e9d8f5]"
                        }`}
                        onClick={() => toggleCategory(category)}
                      >
                        <span>{style.emoji}</span>
                        <span>{category}</span>
                        <span className="ml-1 opacity-70">({count})</span>
                      </button>
                    )
                  })}
              </div>

              <div className="space-y-3">
                {Object.entries(categoryCount)
                  .filter(([category]) => category !== "Other")
                  .sort(([a], [b]) => a.localeCompare(b))
                  .concat(categoryCount["Other"] ? [["Other", categoryCount["Other"]]] : [])
                  .map(([category, count]) => {
                    const style = getCategoryStyle(category)
                    const isSelected = selectedCategories.includes(category)

                    return (
                      <div key={category} className="flex items-center">
                        <label className="flex items-center space-x-3 w-full cursor-pointer p-2 hover:bg-gray-50 rounded-md">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              toggleCategory(category)
                              // Apply filters immediately
                              const newSelectedCategories = isSelected
                                ? selectedCategories.filter((c) => c !== category)
                                : [...selectedCategories, category]

                              const filtered = allPlans.filter((plan) => {
                                if (newSelectedCategories.length === 0) return true
                                return newSelectedCategories.includes(normalizeCategory(plan.category))
                              })

                              setPlans(filtered)
                            }}
                            className="h-5 w-5 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                          />
                          <span className="flex items-center text-base font-medium text-gray-700">
                            <span className="mr-2 text-lg">{style.emoji}</span>
                            {category} ({count})
                          </span>
                        </label>
                      </div>
                    )
                  })}
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  onClick={() => setShowCategoryModal(false)}
                  className="bg-[#CDB4DB] hover:bg-[#BEA5CC] text-white"
                >
                  Apply Filters
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Distance Filter Modal */}
      {showDistanceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-[200]">
          <div className="bg-white rounded-lg shadow-xl w-[90%] max-w-md">
            <div className="p-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Distance Filter</h3>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowDistanceModal(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-3">
                <div
                  className={`p-3 rounded-md cursor-pointer ${
                    distanceFilter === null ? "bg-purple-100 border border-purple-300" : "hover:bg-gray-50"
                  }`}
                  onClick={() => handleDistanceSelect(null)}
                >
                  <div className="flex items-center">
                    <div
                      className={`w-5 h-5 rounded-full mr-3 ${
                        distanceFilter === null ? "bg-[#CDB4DB]" : "border border-gray-300"
                      }`}
                    >
                      {distanceFilter === null && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                    <span className="text-base font-medium">Any Distance</span>
                  </div>
                </div>

                {distanceOptions.map((distance) => (
                  <div
                    key={distance}
                    className={`p-3 rounded-md cursor-pointer ${
                      distanceFilter === distance ? "bg-purple-100 border border-purple-300" : "hover:bg-gray-50"
                    }`}
                    onClick={() => handleDistanceSelect(distance)}
                  >
                    <div className="flex items-center">
                      <div
                        className={`w-5 h-5 rounded-full mr-3 ${
                          distanceFilter === distance ? "bg-[#CDB4DB]" : "border border-gray-300"
                        }`}
                      >
                        {distanceFilter === distance && (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          </div>
                        )}
                      </div>
                      <span className="text-base font-medium">Within {distance} miles</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <Button
                  onClick={() => setShowDistanceModal(false)}
                  className="bg-[#CDB4DB] hover:bg-[#BEA5CC] text-white"
                >
                  Apply Filter
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Map Controls */}
      <div className="absolute top-4 left-4 z-[100] flex flex-col gap-2">
        <Button
          onClick={() => router.push("/")}
          variant="default"
          size="sm"
          className="bg-white text-gray-700 hover:bg-[#F5EFFA] shadow-lg transition-all duration-200 hover:shadow-xl rounded-full"
        >
          <ChevronLeft className="h-4 w-4 mr-2 text-[#CDB4DB]" />
          Back to Home
        </Button>
      </div>

      {/* Bottom Controls */}
      <div className="fixed bottom-24 right-4 z-[100] flex flex-col gap-2">
        <Button
          onClick={handleRefresh}
          variant="default"
          size="icon"
          className="bg-white/80 backdrop-blur-md hover:bg-[#F5EFFA] shadow-lg transition-all duration-200 hover:shadow-xl h-12 w-12 rounded-full"
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#CDB4DB]" />
          ) : (
            <RefreshCw className="h-5 w-5 text-[#CDB4DB]" />
          )}
        </Button>

        <Button
          onClick={() => setUseListView(true)}
          variant="default"
          size="icon"
          className="bg-white/80 backdrop-blur-md hover:bg-[#F5EFFA] shadow-lg h-12 w-12 rounded-full"
        >
          <Map className="h-5 w-5 text-[#CDB4DB]" />
        </Button>

        <Popover open={showLegend} onOpenChange={setShowLegend}>
          <PopoverTrigger asChild>
            <Button
              variant="default"
              size="icon"
              className="bg-white/80 backdrop-blur-md hover:bg-[#F5EFFA] shadow-lg h-12 w-12 rounded-full"
            >
              <Info className="h-5 w-5 text-[#CDB4DB]" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0 z-[200]" align="end">
            <div className="p-4 bg-white/95 backdrop-blur-md rounded-lg shadow-lg">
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

      {/* Location Button - Only show if geolocation is available */}
      <div className="fixed bottom-4 right-4 z-[100]">
        <Button
          onClick={getUserLocation}
          variant="default"
          size="icon"
          className="bg-[#CDB4DB] hover:bg-[#BEA5CC] text-white h-14 w-14 rounded-full shadow-lg transition-all duration-200 hover:shadow-xl"
        >
          <MapPin className="h-6 w-6" />
        </Button>
      </div>

      {/* Status Bar */}
      <div className="absolute bottom-4 left-4 z-[100] bg-white/80 backdrop-blur-md px-4 py-2 rounded-xl shadow-xl text-sm border border-gray-100 max-w-[calc(100%-120px)]">
        <p className="text-gray-700 truncate">
          {plans.length} plans available • Last updated: {lastUpdated.toLocaleTimeString()}
          {selectedCategories.length > 0 && ` • Categories: ${selectedCategories.length} selected`}
          {distanceFilter && userLocation && ` • Distance: Within ${distanceFilter} miles`}
        </p>
      </div>

      {/* Plan Detail Dialog */}
      {selectedPlan && (
        <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}

      <style jsx global>{`
        .hide-scrollbar {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;  /* Chrome, Safari and Opera */
        }
      `}</style>
    </>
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
