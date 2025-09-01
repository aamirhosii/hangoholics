"use client"

import type React from "react"

import { useEffect, useState, useCallback } from "react"
import { formatDistanceToNow, parseISO, format, isAfter, addHours } from "date-fns"
import type { Plan } from "@/lib/types"
import {
  CalendarIcon,
  MapPinIcon,
  UsersIcon,
  RefreshCcw,
  DollarSign,
  X,
  MessageSquare,
  LogIn,
  ChevronRight,
  Filter,
  Search,
  Eye,
  Flame,
  Heart,
  Share2,
  Bookmark,
} from "lucide-react"
import { ClockIcon } from "lucide-react" // FIX: Import Clock Icon
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import PlanDetailDialog from "./plan-detail-dialog"
import { supabaseClient } from "@/lib/supabase"
import { calculateDistance, formatDistance } from "@/utils/distance"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { createClientSupabaseClient } from "@/lib/supabase"
import { recordClientPlanInteraction } from "@/actions/client-analytics-actions"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { motion } from "framer-motion"
import { sharePlan } from "@/utils/share-utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "@/components/ui/use-toast"

// Conditionally import the Slider component to prevent errors if it's not available
let Slider: any
try {
  Slider = require("@/components/ui/slider").Slider
} catch (error) {
  console.warn("Slider component not available:", error)
  // Create a fallback Slider component
  Slider = ({ value, onValueChange, min, max, step, disabled }: any) => (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value?.[0] || min}
      onChange={(e) => onValueChange?.([Number.parseInt(e.target.value)])}
      disabled={disabled}
      className="w-full h-2 bg-slate-100 rounded-full appearance-none cursor-pointer"
    />
  )
}

const PLAN_CATEGORIES = [
  "Sports",
  "Food",
  "Entertainment",
  "Social",
  "Education",
  "Business",
  "Travel",
  "Video Games",
  "Other",
]

// Update the normalizeCategory function to match exactly with PLAN_CATEGORIES
const normalizeCategory = (category: string | null): string => {
  if (!category) return "Other"

  // Convert to lowercase for comparison
  const lowerCategory = category.toLowerCase()

  // Match with PLAN_CATEGORIES
  if (lowerCategory === "sport" || lowerCategory === "sports") {
    return "Sports"
  }
  if (lowerCategory === "food" || lowerCategory === "dining" || lowerCategory === "food & dining") {
    return "Food"
  }
  if (lowerCategory === "music" || lowerCategory === "concert" || lowerCategory === "entertainment") {
    return "Entertainment"
  }
  if (
    lowerCategory === "movie" ||
    lowerCategory === "movies" ||
    lowerCategory === "film" ||
    lowerCategory === "cinema"
  ) {
    return "Entertainment"
  }
  if (lowerCategory === "social" || lowerCategory === "party" || lowerCategory === "gathering") {
    return "Social"
  }
  if (lowerCategory === "education" || lowerCategory === "study" || lowerCategory === "learning") {
    return "Education"
  }
  if (lowerCategory === "business" || lowerCategory === "work" || lowerCategory === "networking") {
    return "Business"
  }
  if (lowerCategory === "travel" || lowerCategory === "trip" || lowerCategory === "journey") {
    return "Travel"
  }
  if (
    lowerCategory === "video games" ||
    lowerCategory === "gaming" ||
    lowerCategory === "games" ||
    lowerCategory === "videogames"
  ) {
    return "Video Games"
  }

  // Check if any category in PLAN_CATEGORIES matches (case insensitive)
  const matchedCategory = PLAN_CATEGORIES.find((c) => c.toLowerCase() === lowerCategory)

  if (matchedCategory) {
    return matchedCategory
  }

  // Default to "Other" if no match
  return "Other"
}

export default function PlanFeed() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [userLocation, setUserLocation] = useState<{ latitude: number | null; longitude: number | null }>({
    latitude: null,
    longitude: null,
  })
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  // Filtering states
  const [maxDistance, setMaxDistance] = useState<number | null>(null)
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [plansWithDistance, setPlansWithDistance] = useState<(Plan & { distance: number | null })[]>([])

  // Check authentication status
  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClientSupabaseClient()
      const { data } = await supabase.auth.getSession()
      setIsAuthenticated(!!data.session)
    }
    checkAuth()
  }, [])

  // Function to fetch user location from profile
  const fetchUserLocation = useCallback(async () => {
    try {
      const supabase = supabaseClient
      const { data: session } = await supabase.auth.getSession()

      if (!session.session?.user) {
        return
      }

      // First check if the latitude and longitude columns exist
      try {
        const { data: userData, error: userError } = await supabase
          .from("users")
          .select("latitude, longitude")
          .eq("id", session.session.user.id)
          .single()

        if (userError) {
          // If the error is about missing columns, we'll just log it
          if (userError.message.includes("column") && userError.message.includes("does not exist")) {
            console.log("Location columns not yet available:", userError.message)
          } else {
            console.error("Error fetching user location:", userError)
          }
          return
        }

        if (userData && userData.latitude && userData.longitude) {
          setUserLocation({
            latitude: userData.latitude,
            longitude: userData.longitude,
          })
        }
      } catch (error) {
        console.error("Error in user location fetch:", error)
      }
    } catch (error) {
      console.error("Error fetching user location:", error)
    }
  }, [])

  // Function to fetch plans via REST API
  const fetchPlans = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsRefreshing(true)
      }

      const response = await fetch("/api/plans")
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`)
      }

      const data = await response.json()

      // Normalize categories in the fetched plans
      const normalizedPlans = data.map((plan: Plan) => ({
        ...plan,
        category: normalizeCategory(plan.category),
      }))

      // Filter out past plans
      const now = new Date()
      const futurePlans = normalizedPlans.filter((plan: Plan) => {
        try {
          const planDate = parseISO(plan.time)
          return isAfter(planDate, now)
        } catch (error) {
          console.error("Error parsing date:", error)
          return false
        }
      })

      // Sort by date (closest first)
      const sortedPlans = futurePlans.sort((a: Plan, b: Plan) => {
        try {
          const dateA = parseISO(a.time)
          const dateB = parseISO(b.time)
          return dateA.getTime() - dateB.getTime()
        } catch (error) {
          console.error("Error sorting dates:", error)
          return 0
        }
      })

      setPlans(sortedPlans)
      setError(null)
      setLastUpdated(new Date())
    } catch (error) {
      console.error("Failed to fetch plans:", error)
      setError("Failed to load plans. Please try refreshing.")
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  // Calculate distances when plans or user location changes
  useEffect(() => {
    if (plans.length > 0) {
      const plansWithDistanceCalculated = plans.map((plan) => {
        const distance = calculateDistance(userLocation.latitude, userLocation.longitude, plan.latitude, plan.longitude)

        return {
          ...plan,
          distance,
        }
      })

      setPlansWithDistance(plansWithDistanceCalculated)
    }
  }, [plans, userLocation])

  // Set up polling for updates and fetch user location
  useEffect(() => {
    // Initial fetch
    fetchPlans()
    fetchUserLocation()

    // Set up polling interval
    const intervalId = setInterval(() => {
      fetchPlans(false) // Don't show loading indicator for background refreshes
    }, 10000) // Poll every 10 seconds

    // Cleanup function
    return () => {
      clearInterval(intervalId)
    }
  }, [fetchPlans, fetchUserLocation])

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
      return format(date, "EEE, MMM d")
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

  // Format the last updated time
  const formatLastUpdated = () => {
    return format(lastUpdated, "h:mm:ss a")
  }

  // Format cost display
  const formatCost = (cost: number | null | undefined) => {
    if (cost === null || cost === undefined) return "Cost not specified"
    if (cost === 0) return "Free"
    return `${cost.toFixed(2)}`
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

  // Apply all filters to plans
  const filteredPlans = plansWithDistance
    .filter((plan) => plan.verify_status !== false)
    .filter((plan) => !selectedCategory || plan.category === selectedCategory)
    .filter((plan) => !maxDistance || plan.distance === null || plan.distance <= maxDistance)
    .filter((plan) => !maxPrice || plan.cost === null || plan.cost <= maxPrice)
    .filter(
      (plan) =>
        !searchTerm ||
        plan.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (plan.description && plan.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        plan.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        plan.category.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    // Sort by distance if user location is available
    .sort((a, b) => {
      if (a.distance === null && b.distance === null) return 0
      if (a.distance === null) return 1
      if (b.distance === null) return -1
      return a.distance - b.distance
    })

  // Reset all filters
  const resetFilters = () => {
    setSelectedCategory(null)
    setMaxDistance(null)
    setMaxPrice(null)
    setSearchTerm("")
  }

  // Handle plan click
  const handlePlanClick = (plan: Plan) => {
    recordClientPlanInteraction(plan.id, "click")
    setSelectedPlan(plan)
  }

  // Get category-specific styling
  const getCategoryStyle = (category: string) => {
    const lowerCategory = category?.toLowerCase() || "other"
    if (lowerCategory === "food")
      return {
        color: "amber",
        emoji: "🍔",
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-amber-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-blue-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-pink-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-green-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-indigo-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-slate-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-emerald-50",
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
        emojiSize: "text-3xl", // Larger emoji
        bgColor: "from-purple-50",
        gradient: "bg-gradient-to-br from-purple-500 to-violet-600",
        lightGradient: "bg-gradient-to-br from-purple-50 to-violet-50/80",
        border: "border-purple-200",
        hoverBorder: "hover:border-purple-300",
        text: "text-purple-700",
        icon: "text-purple-500",
      }
    return {
      color: "gray",
      emoji: "📌",
      emojiSize: "text-3xl", // Larger emoji
      bgColor: "from-gray-50",
      gradient: "bg-gradient-to-br from-gray-500 to-slate-600",
      lightGradient: "bg-gradient-to-br from-gray-50 to-slate-50/80",
      border: "border-gray-200",
      hoverBorder: "hover:border-gray-300",
      text: "text-gray-700",
      icon: "text-gray-500",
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
      <div className="flex flex-col space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 w-48 bg-gray-200 animate-pulse rounded"></div>
          <div className="h-8 w-24 bg-gray-200 animate-pulse rounded"></div>
        </div>
        <div className="h-12 w-full bg-gray-200 animate-pulse rounded"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-gray-200 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-1 bg-gradient-to-b from-pink-500 to-orange-500 rounded-full"></div>
            <h2 className="text-2xl font-bold text-gray-800">Live Plans</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className={`${viewMode === "grid" ? "bg-blue-50 border-blue-200 text-blue-700" : ""}`}
              onClick={() => setViewMode("grid")}
            >
              <div className="grid grid-cols-2 gap-0.5 h-4 w-4 mr-1">
                <div className="bg-current rounded-sm"></div>
                <div className="bg-current rounded-sm"></div>
                <div className="bg-current rounded-sm"></div>
                <div className="bg-current rounded-sm"></div>
              </div>
              Grid
            </Button>
            <Button
              variant="outline"
              size="sm"
              className={`${viewMode === "list" ? "bg-blue-50 border-blue-200 text-blue-700" : ""}`}
              onClick={() => setViewMode("list")}
            >
              <div className="flex flex-col gap-0.5 h-4 w-4 mr-1">
                <div className="h-1 w-full bg-current rounded-sm"></div>
                <div className="h-1 w-full bg-current rounded-sm"></div>
                <div className="h-1 w-full bg-current rounded-sm"></div>
              </div>
              List
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search plans by title, description, or location..."
              className="pl-10 border-gray-200"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                onClick={() => setSearchTerm("")}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <Popover open={showFilters} onOpenChange={setShowFilters}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="flex items-center gap-2 border-gray-200 text-gray-700 sm:w-auto w-full"
              >
                <Filter className="h-4 w-4" />
                Filters
                {(selectedCategory !== null || maxDistance !== null || maxPrice !== null) && (
                  <Badge className="ml-1 bg-blue-100 text-blue-700 hover:bg-blue-200">
                    {[selectedCategory, maxDistance, maxPrice].filter(Boolean).length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-gray-900">Filters</h3>
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="h-8 px-2 text-xs text-gray-500">
                    Reset all
                  </Button>
                </div>

                {/* Category filter */}
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-sm font-medium">
                    Category
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {PLAN_CATEGORIES.map((category) => {
                      const style = getCategoryStyle(category)
                      return (
                        <Button
                          key={category}
                          variant="outline"
                          size="sm"
                          className={`justify-start ${
                            selectedCategory === category
                              ? `bg-${style.color}-50 border-${style.color}-200 text-${style.color}-700`
                              : ""
                          }`}
                          onClick={() => setSelectedCategory(selectedCategory === category ? null : category)}
                        >
                          <span className="mr-1.5">{style.emoji}</span>
                          {category}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                {/* Distance filter */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="distance" className="text-sm font-medium">
                      Maximum Distance
                    </Label>
                    <span className="text-xs text-gray-500">{maxDistance ? `${maxDistance} km` : "No limit"}</span>
                  </div>
                  <Slider
                    id="distance"
                    min={0}
                    max={100}
                    step={5}
                    value={maxDistance !== null ? [maxDistance] : [100]}
                    onValueChange={(value: number[]) => setMaxDistance(value[0] < 100 ? value[0] : null)}
                    disabled={!userLocation.latitude || !userLocation.longitude}
                  />
                  {!userLocation.latitude && !userLocation.longitude && (
                    <p className="text-xs text-amber-600">
                      Set your location in profile settings to use distance filtering
                    </p>
                  )}
                </div>

                {/* Price filter */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="price" className="text-sm font-medium">
                      Maximum Price
                    </Label>
                    <span className="text-xs text-gray-500">
                      {maxPrice !== null ? `$${maxPrice.toFixed(2)}` : "No limit"}
                    </span>
                  </div>
                  <Slider
                    id="price"
                    min={0}
                    max={200}
                    step={10}
                    value={maxPrice !== null ? [maxPrice] : [200]}
                    onValueChange={(value: number[]) => setMaxPrice(value[0] < 200 ? value[0] : null)}
                  />
                </div>

                {/* Active filters summary */}
                {(selectedCategory !== null || maxDistance !== null || maxPrice !== null) && (
                  <div className="pt-2 border-t border-gray-100">
                    <h4 className="text-xs font-medium text-gray-500 mb-2">Active filters:</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedCategory && (
                        <Badge variant="outline" className="flex items-center gap-1 bg-blue-50">
                          Category: {selectedCategory}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedCategory(null)}
                            className="h-4 w-4 p-0 ml-1"
                          >
                            <X className="h-3 w-3" />
                            <span className="sr-only">Remove</span>
                          </Button>
                        </Badge>
                      )}
                      {maxDistance !== null && (
                        <Badge variant="outline" className="flex items-center gap-1 bg-blue-50">
                          Distance: {maxDistance} km
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMaxDistance(null)}
                            className="h-4 w-4 p-0 ml-1"
                          >
                            <X className="h-3 w-3" />
                            <span className="sr-only">Remove</span>
                          </Button>
                        </Badge>
                      )}
                      {maxPrice !== null && (
                        <Badge variant="outline" className="flex items-center gap-1 bg-blue-50">
                          Price: ${maxPrice.toFixed(2)}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMaxPrice(null)}
                            className="h-4 w-4 p-0 ml-1"
                          >
                            <X className="h-3 w-3" />
                            <span className="sr-only">Remove</span>
                          </Button>
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Category chips */}
        <div className="flex overflow-x-auto px-1 py-2 gap-2 hide-scrollbar -mx-1 scroll-smooth snap-x">
          <Button
            key="all"
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(null)}
            className={`
  ${selectedCategory === null ? "bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black" : "border-gray-200 text-gray-700 hover:bg-gray-50"}
    rounded-full flex items-center justify-center h-9 whitespace-nowrap
  `}
          >
            <span className="mr-1">🌟</span> All Categories
          </Button>

          {PLAN_CATEGORIES.map((category) => {
            const style = getCategoryStyle(category)
            return (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={`
                  ${selectedCategory === category ? style.gradient + " text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}
                  rounded-full flex items-center justify-center h-9 whitespace-nowrap
                `}
              >
                <span className="mr-1">{style.emoji}</span> {category}
              </Button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 flex justify-between items-center">
          <p>{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchPlans()}
            disabled={isRefreshing}
            className="touch-friendly border border-blue-200 text-blue-600 hover:bg-blue-50 rounded-full"
          >
            {isRefreshing ? (
              <span className="flex items-center gap-1">
                <RefreshCcw className="h-3 w-3 animate-spin" />
                Refreshing...
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <RefreshCcw className="h-3 w-3" />
                Refresh
              </span>
            )}
          </Button>
        </div>
      )}

      <div className="mb-4 flex justify-between items-center">
        <p className="text-xs text-gray-500">
          {filteredPlans.length} plans found • Last updated: {formatLastUpdated()}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchPlans()}
          disabled={isRefreshing}
          className="touch-friendly border border-[#e5d5f0] text-[#9b7cb0] hover:bg-[#f0e6f5] rounded-full"
        >
          {isRefreshing ? (
            <span className="flex items-center gap-1">
              <RefreshCcw className="h-3 w-3 animate-spin" />
              Refreshing...
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <RefreshCcw className="h-3 w-3" />
              Refresh
            </span>
          )}
        </Button>
      </div>

      {plans.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-xl border border-gray-200 shadow-md">
          <p className="text-gray-500">No verified plans available yet. Be the first to drop a plan!</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-xl border border-gray-200 shadow-md">
          <p className="text-gray-500">
            No plans found with the current filters. Try adjusting your filters or create a new plan!
          </p>
        </div>
      ) : (
        <>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full max-w-full overflow-hidden">
              {filteredPlans.map((plan) => {
                const style = getCategoryStyle(plan.category)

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
                    className={`rounded-xl border ${style.border} ${style.hoverBorder} transition-all h-full flex flex-col cursor-pointer bg-white relative group card-mobile-friendly w-full max-w-full box-border`}
                    onClick={() => handlePlanClick(plan)}
                  >
                    {/* Category Icon Banner - Large and Prominent */}
                    <div className={`${style.gradient} p-3 text-white flex items-center`}>
                      <div className="flex justify-between items-center w-full">
                        <div className="flex items-center gap-2">
                          <span className={`${style.emojiSize} mr-2`}>{style.emoji}</span>
                          <Badge className="truncate max-w-[120px] bg-white/20 text-white border-0 backdrop-blur-sm">
                            {plan.category}
                          </Badge>
                        </div>
                        {isHappeningSoon(plan.time) && (
                          <Badge className="bg-red-500 text-white border-0 animate-pulse">
                            <ClockIcon className="h-3 w-3 mr-1" /> Soon
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Plan Title with Glass Effect */}
                    <div className="px-4 py-3 bg-white/80 backdrop-blur-sm border-b">
                      <h3 className="text-lg font-bold text-gray-800 line-clamp-1">{plan.title}</h3>
                    </div>

                    {/* Card Body with Enhanced Visuals */}
                    <div className="p-4 flex-grow bg-white">
                      {plan.description && (
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{plan.description}</p>
                      )}

                      <div className="space-y-3.5 text-sm">
                        <div className="flex items-center gap-3 text-gray-600">
                          <CalendarIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                          <span className="font-medium">{formatEventDate(plan.time)}</span>
                        </div>
                        <div className="flex items-center gap-3 text-gray-600">
                          <ClockIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                          <span>{formatEventTime(plan.time)}</span>
                        </div>
                        <div className="flex items-center gap-3 text-gray-600">
                          <MapPinIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                          <span className="break-words max-w-[90%]">{plan.location}</span>
                        </div>

                        {/* Distance information */}
                        {plan.distance !== null && (
                          <div className="flex items-center gap-3 text-gray-600">
                            <MapPinIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                            <span>{formatDistance(plan.distance)}</span>
                          </div>
                        )}

                        {/* Cost information with enhanced styling */}
                        <div className="flex items-center gap-3 text-gray-600">
                          <DollarSign className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                          <span>
                            {plan.cost === 0 ? (
                              <span className="text-green-600 font-medium px-2 py-0.5 bg-green-50 rounded-full">
                                Free
                              </span>
                            ) : plan.cost ? (
                              <span className="font-medium">${plan.cost.toFixed(2)}</span>
                            ) : (
                              "Cost not specified"
                            )}
                          </span>
                        </div>

                        {plan.max_participants && (
                          <div className="flex items-center gap-3 text-gray-600">
                            <UsersIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                            <span>
                              Max participants: <span className="font-medium">{plan.max_participants}</span>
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
                        <span className="text-xs text-gray-500">{formatDate(plan.created_at)}</span>
                      </div>

                      <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-200/50">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1 text-gray-500 text-xs">
                            <Eye className="h-3.5 w-3.5" />
                            <span>{plan.view_count || 0}</span>
                          </div>
                          {plan.hotness_score > 0 && (
                            <div className="flex items-center gap-1 text-orange-500 text-xs">
                              <Flame className="h-3.5 w-3.5" />
                              <span>{Math.round(plan.hotness_score * 10) / 10}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-3">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  className="text-gray-400 hover:text-rose-500 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (!isAuthenticated) {
                                      toast({
                                        title: "Sign in required",
                                        description: "Please sign in to like plans",
                                      })
                                      return
                                    }
                                    toast({
                                      title: "Plan liked",
                                      description: "This plan has been added to your liked plans",
                                    })
                                  }}
                                >
                                  <Heart className="h-5 w-5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Like this plan</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  className="text-gray-400 hover:text-blue-500 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    navigator.clipboard
                                      .writeText(`${window.location.origin}/plan/${plan.id}`)
                                      .then(() => {
                                        toast({
                                          title: "Link copied",
                                          description: "Plan link copied to clipboard",
                                        })
                                      })
                                      .catch((err) => {
                                        console.error("Failed to copy:", err)
                                        toast({
                                          title: "Failed to copy link",
                                          description: "Please try again",
                                          variant: "destructive",
                                        })
                                      })
                                  }}
                                >
                                  <Share2 className="h-5 w-5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Share this plan</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  className="text-gray-400 hover:text-yellow-500 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (!isAuthenticated) {
                                      toast({
                                        title: "Sign in required",
                                        description: "Please sign in to save plans",
                                      })
                                      return
                                    }
                                    toast({
                                      title: "Plan saved",
                                      description: "This plan has been saved to your bookmarks",
                                    })
                                  }}
                                >
                                  <Bookmark className="h-5 w-5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Save this plan</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPlans.map((plan) => {
                const style = getCategoryStyle(plan.category)

                return (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    whileHover={{
                      x: 3,
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
                    }}
                    className={`rounded-xl overflow-hidden border ${style.border} ${style.hoverBorder} transition-all duration-300 cursor-pointer bg-white relative group`}
                    onClick={() => handlePlanClick(plan)}
                  >
                    <div className="flex flex-col sm:flex-row">
                      {/* Left Column with Enhanced Design */}
                      <div className={`${style.gradient} p-4 sm:w-72 flex-shrink-0 text-white relative`}>
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`${style.emojiSize}`}>{style.emoji}</span>
                          <Badge className="truncate max-w-[120px] bg-white/20 text-white border-0 backdrop-blur-sm">
                            {plan.category}
                          </Badge>
                        </div>

                        <h3 className="text-xl font-bold mb-4 text-white line-clamp-1">{plan.title}</h3>

                        <div className="space-y-2.5 text-sm text-white/90">
                          <div className="flex items-center gap-3">
                            <CalendarIcon className="h-5 w-5 text-white/80 flex-shrink-0" />
                            <span className="font-medium">{formatEventDate(plan.time)}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <ClockIcon className="h-5 w-5 text-white/80 flex-shrink-0" />
                            <span>{formatEventTime(plan.time)}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <DollarSign className="h-5 w-5 text-white/80 flex-shrink-0" />
                            <span>
                              {plan.cost === 0 ? (
                                <span className="text-white font-medium bg-white/20 px-2 py-0.5 rounded-full">
                                  Free
                                </span>
                              ) : plan.cost ? (
                                `$${plan.cost.toFixed(2)}`
                              ) : (
                                "Cost not specified"
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/20 flex items-center gap-2">
                          <Avatar className="h-7 w-7 border-2 border-white/30">
                            <AvatarImage src="/generic-user-silhouette.png" alt={plan.user_name || "User"} />
                            <AvatarFallback>{plan.user_name?.charAt(0) || "U"}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-white/90 font-medium">{plan.user_name || "Anonymous"}</span>
                        </div>
                      </div>

                      {/* Right Column with Enhanced Content */}
                      <div className="p-4 flex-1">
                        <div className="flex items-center justify-between mb-3">
                          {isHappeningSoon(plan.time) && (
                            <Badge className="bg-red-500 text-white border-0 animate-pulse">
                              <ClockIcon className="h-3 w-3 mr-1" /> Happening Soon
                            </Badge>
                          )}
                          <span className="text-xs text-gray-500">{formatDate(plan.created_at)}</span>
                        </div>

                        {plan.description && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-3">{plan.description}</p>
                        )}

                        <div className="flex flex-wrap gap-3 mb-3">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPinIcon className={`h-5 w-5 ${style.icon} flex-shrink-0`} />
                            <span className="truncate max-w-[90%] font-medium">{plan.location}</span>
                          </div>

                          {plan.distance !== null && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <span className="text-gray-400">•</span>
                              <span>{formatDistance(plan.distance)}</span>
                            </div>
                          )}

                          {plan.max_participants && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <span className="text-gray-400">•</span>
                              <UsersIcon className="h-5 w-5 flex-shrink-0" />
                              <span>
                                Max: <span className="font-medium">{plan.max_participants}</span>
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1 text-gray-500 text-xs">
                              <Eye className="h-3.5 w-3.5" />
                              <span>{plan.view_count || 0} views</span>
                            </div>
                            {plan.hotness_score > 0 && (
                              <div className="flex items-center gap-1 text-orange-500 text-xs">
                                <Flame className="h-3.5 w-3.5" />
                                <span>{Math.round(plan.hotness_score * 10) / 10}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-3 items-center">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="text-gray-400 hover:text-rose-500 transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      if (!isAuthenticated) {
                                        toast({
                                          title: "Sign in required",
                                          description: "Please sign in to like plans",
                                        })
                                        return
                                      }
                                      toast({
                                        title: "Plan liked",
                                        description: "This plan has been added to your liked plans",
                                      })
                                    }}
                                  >
                                    <Heart className="h-5 w-5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Like this plan</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="text-gray-400 hover:text-blue-500 transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      navigator.clipboard
                                        .writeText(`${window.location.origin}/plan/${plan.id}`)
                                        .then(() => {
                                          toast({
                                            title: "Link copied",
                                            description: "Plan link copied to clipboard",
                                          })
                                        })
                                        .catch((err) => {
                                          console.error("Failed to copy:", err)
                                          toast({
                                            title: "Failed to copy link",
                                            description: "Please try again",
                                            variant: "destructive",
                                          })
                                        })
                                    }}
                                  >
                                    <Share2 className="h-5 w-5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Share this plan</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="text-gray-400 hover:text-yellow-500 transition-colors"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      if (!isAuthenticated) {
                                        toast({
                                          title: "Sign in required",
                                          description: "Please sign in to save plans",
                                        })
                                        return
                                      }
                                      toast({
                                        title: "Plan saved",
                                        description: "This plan has been saved to your bookmarks",
                                      })
                                    }}
                                  >
                                    <Bookmark className="h-5 w-5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Save this plan</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <Button variant="ghost" size="sm" className="h-7 px-2 text-blue-600">
                              View Details <ChevronRight className="h-3 w-3 ml-1" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}

          {/* Call to action for non-logged in users */}
          {!isAuthenticated && (
            <div className="mt-8 bg-gradient-to-r from-pink-50 to-orange-50 rounded-xl p-6 border border-pink-100 shadow-sm">
              <div className="text-center max-w-2xl mx-auto">
                <h3 className="text-xl font-bold text-pink-800 mb-2">Want to join these plans?</h3>
                <p className="text-pink-600 mb-6">
                  Sign up to join events, create your own plans, and connect with other people in your area.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center w-full max-w-full overflow-hidden">
                  <div className="w-full sm:w-auto box-border">
                    <Button
                      className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium w-full box-border px-4"
                      onClick={() => {
                        const event = new CustomEvent("open-sign-in-form")
                        window.dispatchEvent(event)
                      }}
                    >
                      <LogIn className="h-4 w-4 mr-2" />
                      Sign in
                    </Button>
                  </div>
                  <div className="w-full sm:w-auto box-border">
                    <Button
                      className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium w-full box-border px-4"
                      onClick={() => {
                        const event = new CustomEvent("open-sign-up-form")
                        window.dispatchEvent(event)
                      }}
                    >
                      Create an account
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </div>
                <div className="mt-6 flex justify-center items-center gap-4 text-sm text-pink-600">
                  <div className="flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" />
                    <span>Chat with others</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <UsersIcon className="h-4 w-4" />
                    <span>Join events</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPinIcon className="h-4 w-4" />
                    <span>Find nearby plans</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
    </div>
  )
}
