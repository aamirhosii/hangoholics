"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  MapPin,
  Grid3X3,
  List,
  Search,
  Filter,
  Calendar,
  Clock,
  X,
  ChevronRight,
  DollarSign,
  ChevronLeft,
} from "lucide-react"
import type { Plan } from "@/lib/types"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format, parseISO } from "date-fns"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"

export default function BrowseClientComponent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialCategory = searchParams.get("category")

  const [plans, setPlans] = useState<Plan[]>([])
  const [filteredPlans, setFilteredPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  // Filter states
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [maxDistance, setMaxDistance] = useState<number>(50) // in miles
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const supabase = createClientSupabaseClient()

  // Fetch plans
  useEffect(() => {
    async function fetchPlans() {
      try {
        setLoading(true)

        // Get current date in ISO format for comparison
        const currentDate = new Date().toISOString()

        const { data, error } = await supabase
          .from("plans")
          .select("*")
          .eq("verify_status", true)
          .is("canceled_at", null)
          .lt("time", currentDate) // Only get plans with time before current time
          .order("time", { ascending: false }) // Most recent past plans first
          .limit(100)

        if (error) throw error

        setPlans(data as Plan[])
        setFilteredPlans(data as Plan[])
      } catch (err) {
        console.error("Error fetching plans:", err)
        setError("Failed to load past plans")
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [supabase])

  // Apply filters
  useEffect(() => {
    let result = [...plans]

    // Apply search filter
    if (searchTerm) {
      result = result.filter(
        (plan) =>
          plan.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (plan.description && plan.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
          plan.location.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Apply category filter
    if (selectedCategory) {
      result = result.filter((plan) => {
        // Normalize the category for comparison
        const normalizedPlanCategory = normalizeCategory(plan.category)
        const normalizedSelectedCategory = normalizeCategory(selectedCategory)
        return normalizedPlanCategory === normalizedSelectedCategory
      })
    }

    // Apply date filter
    if (selectedDate) {
      const dateString = format(selectedDate, "yyyy-MM-dd")
      result = result.filter((plan) => {
        if (!plan.time) return false
        try {
          const planDate = parseISO(plan.time)
          return format(planDate, "yyyy-MM-dd") === dateString
        } catch (e) {
          return false
        }
      })
    }

    // Apply price filter
    if (maxPrice !== null) {
      result = result.filter((plan) => {
        if (plan.cost === null || plan.cost === undefined) return true
        return plan.cost <= maxPrice
      })
    }

    // Apply distance filter (would need user location and plan coordinates)
    // This is a placeholder - actual implementation would use geolocation

    setFilteredPlans(result)
  }, [plans, searchTerm, selectedCategory, selectedDate, maxPrice, maxDistance])

  // Reset filters
  const resetFilters = () => {
    setSearchTerm("")
    setSelectedCategory(null)
    setSelectedDate(undefined)
    setMaxDistance(50)
    setMaxPrice(null)
  }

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
      Food: { color: "amber", emoji: "🍔" },
      Sports: { color: "blue", emoji: "🏀" },
      Entertainment: { color: "pink", emoji: "🎵" },
      Social: { color: "green", emoji: "🎉" },
      Education: { color: "indigo", emoji: "📚" },
      Business: { color: "slate", emoji: "💼" },
      Travel: { color: "emerald", emoji: "✈️" },
      "Video Games": { color: "cyan", emoji: "🎮" },
      Outdoors: { color: "lime", emoji: "🏞️" },
      "Arts & Culture": { color: "rose", emoji: "🎨" },
      Nightlife: { color: "sky", emoji: "🌃" },
      "Health & Wellness": { color: "teal", emoji: "🧘" },
      Technology: { color: "blue", emoji: "💻" },
      Community: { color: "orange", emoji: "👥" },
      Other: { color: "gray", emoji: "📌" },
    }

    return styleMap[normalizedCategory] || { color: "gray", emoji: "📌" }
  }

  // Format cost display
  const formatCost = (cost: number | null | undefined) => {
    if (cost === null || cost === undefined) return "Price not specified"
    if (cost === 0) return "Free"
    return `$${cost.toFixed(2)}`
  }

  // Helper function to get image based on category
  function getCategoryImage(category: string): string {
    const normalizedCategory = normalizeCategory(category)

    const categoryMap: Record<string, string> = {
      Food: "/vibrant-market-eats.png",
      Sports: "/diverse-athletes-in-motion.png",
      Entertainment: "/vibrant-city-festival.png",
      Education: "/diverse-minds-learning.png",
      Business: "/business-meeting-collaboration.png",
      Social: "/social-gathering.png",
      Travel: "/outdoor-planning-session.png",
      "Video Games": "/cartoon-social-planning.png",
      Outdoors: "/outdoor-planning-session.png",
      "Arts & Culture": "/diverse-minds-learning.png",
      Nightlife: "/vibrant-city-gathering.png",
      "Health & Wellness": "/social-gathering.png",
      Technology: "/business-meeting-collaboration.png",
      Community: "/social-gathering.png",
      Other: "/social-gathering.png",
    }

    return categoryMap[normalizedCategory] || "/social-gathering.png"
  }

  // Render loading state with skeletons
  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex flex-col space-y-6">
          <div className="flex justify-between items-center">
            <Skeleton className="h-10 w-48" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>

          <div className="flex gap-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-32" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array(8)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="rounded-xl overflow-hidden border border-gray-200">
                  <Skeleton className="h-48 w-full" />
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <div className="flex gap-2">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    )
  }

  // Render error state
  if (error) {
    return (
      <div className="container mx-auto py-6 flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    )
  }

  // Count plans by category
  const categoryCount: Record<string, number> = {}
  plans.forEach((plan) => {
    const category = normalizeCategory(plan.category)
    categoryCount[category] = (categoryCount[category] || 0) + 1
  })

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button onClick={() => router.push("/explore")} variant="outline" size="sm" className="mr-2">
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">Past Plans</h1>
          </div>

          <Tabs defaultValue="grid" className="w-auto">
            <TabsList className="grid w-auto grid-cols-3">
              <TabsTrigger value="grid" onClick={() => setViewMode("grid")}>
                <Grid3X3 className="h-4 w-4 mr-2" />
                Grid
              </TabsTrigger>
              <TabsTrigger value="list" onClick={() => setViewMode("list")}>
                <List className="h-4 w-4 mr-2" />
                List
              </TabsTrigger>
              <TabsTrigger value="map" onClick={() => router.push("/explore-map")}>
                <MapPin className="h-4 w-4 mr-2" />
                Map
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Search and filters */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search plans..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Popover open={showFilters} onOpenChange={setShowFilters}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Filters
                  {(selectedDate || maxPrice !== null || maxDistance !== 50) && (
                    <Badge className="ml-1 bg-[#9b7cb0]">
                      {[selectedDate ? 1 : 0, maxPrice !== null ? 1 : 0, maxDistance !== 50 ? 1 : 0].reduce(
                        (a, b) => a + b,
                        0,
                      )}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Filters</h3>
                    <Button variant="ghost" size="sm" onClick={resetFilters} className="h-8 px-2 text-xs text-gray-500">
                      Reset all
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-medium mb-2">Date</h4>
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      className="border rounded-md"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Maximum Price</h4>
                      <span className="text-xs text-gray-500">
                        {maxPrice !== null ? `$${maxPrice.toFixed(2)}` : "No limit"}
                      </span>
                    </div>
                    <Slider
                      value={maxPrice !== null ? [maxPrice] : [200]}
                      min={0}
                      max={200}
                      step={10}
                      onValueChange={(value) => setMaxPrice(value[0] < 200 ? value[0] : null)}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Maximum Distance</h4>
                      <span className="text-xs text-gray-500">{maxDistance} miles</span>
                    </div>
                    <Slider
                      value={[maxDistance]}
                      min={1}
                      max={100}
                      step={5}
                      onValueChange={(value) => setMaxDistance(value[0])}
                    />
                  </div>

                  {/* Active filters summary */}
                  {(selectedDate || maxPrice !== null || maxDistance !== 50) && (
                    <div className="pt-2 border-t border-gray-100">
                      <h4 className="text-xs font-medium text-gray-500 mb-2">Active filters:</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedDate && (
                          <Badge variant="outline" className="flex items-center gap-1 bg-[#f0e6f5]">
                            Date: {format(selectedDate, "MMM d, yyyy")}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedDate(undefined)}
                              className="h-4 w-4 p-0 ml-1"
                            >
                              <X className="h-3 w-3" />
                              <span className="sr-only">Remove</span>
                            </Button>
                          </Badge>
                        )}
                        {maxPrice !== null && (
                          <Badge variant="outline" className="flex items-center gap-1 bg-[#f0e6f5]">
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
                        {maxDistance !== 50 && (
                          <Badge variant="outline" className="flex items-center gap-1 bg-[#f0e6f5]">
                            Distance: {maxDistance} miles
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setMaxDistance(50)}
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

            {(selectedCategory || selectedDate || searchTerm || maxPrice !== null || maxDistance !== 50) && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="sm:hidden">
                <X className="h-4 w-4 mr-2" />
                Clear All Filters
              </Button>
            )}
          </div>

          {/* Category filter */}
          <div className="filter-by-category">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Filter by Category</h3>
            <div className="flex overflow-x-auto pb-2 gap-2 hide-scrollbar">
              <Button
                key="all"
                variant={selectedCategory === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(null)}
                className={`
                  ${selectedCategory === null ? "bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}
                  rounded-full flex items-center justify-center h-9 whitespace-nowrap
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
                      onClick={() => setSelectedCategory(category)}
                      className={`
                        ${selectedCategory === category ? "bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"}
                        rounded-full flex items-center justify-center h-9 whitespace-nowrap
                      `}
                    >
                      <span className="mr-1">{style.emoji}</span> {category} ({count})
                    </Button>
                  )
                })}
            </div>
          </div>

          {/* Active filters display */}
          {(selectedCategory || selectedDate || maxPrice !== null || maxDistance !== 50) && (
            <div className="flex flex-wrap gap-2">
              {selectedCategory && (
                <Badge className="bg-[#f0e6f5] text-[#9b7cb0] hover:bg-[#e5d5f0] border-0">
                  Category: {selectedCategory}
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedCategory(null)} />
                </Badge>
              )}

              {selectedDate && (
                <Badge className="bg-[#f0e6f5] text-[#9b7cb0] hover:bg-[#e5d5f0] border-0">
                  Date: {format(selectedDate, "MMM d, yyyy")}
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedDate(undefined)} />
                </Badge>
              )}

              {maxPrice !== null && (
                <Badge className="bg-[#f0e6f5] text-[#9b7cb0] hover:bg-[#e5d5f0] border-0">
                  Max Price: ${maxPrice.toFixed(2)}
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setMaxPrice(null)} />
                </Badge>
              )}

              {maxDistance !== 50 && (
                <Badge className="bg-[#f0e6f5] text-[#9b7cb0] hover:bg-[#e5d5f0] border-0">
                  Distance: {maxDistance} miles
                  <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setMaxDistance(50)} />
                </Badge>
              )}

              <Button variant="ghost" size="sm" onClick={resetFilters} className="hidden sm:flex h-6 px-2 text-xs">
                Clear All
              </Button>
            </div>
          )}
        </div>

        {/* Plans display */}
        {filteredPlans.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">No past plans found</h2>
            <p className="text-gray-600 mb-4">Try adjusting your filters or search terms</p>
            <Button onClick={resetFilters} className="bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white">
              Reset Filters
            </Button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredPlans.map((plan) => {
              const style = getCategoryStyle(plan.category || "Other")
              const colorClass =
                {
                  amber: "bg-amber-50 border-amber-200 hover:border-amber-300",
                  blue: "bg-blue-50 border-blue-200 hover:border-blue-300",
                  pink: "bg-pink-50 border-pink-200 hover:border-pink-300",
                  green: "bg-green-50 border-green-200 hover:border-green-300",
                  indigo: "bg-indigo-50 border-indigo-200 hover:border-indigo-300",
                  slate: "bg-slate-50 border-slate-200 hover:border-slate-300",
                  emerald: "bg-emerald-50 border-emerald-200 hover:border-emerald-300",
                  cyan: "bg-cyan-50 border-cyan-200 hover:border-cyan-300",
                  lime: "bg-lime-50 border-lime-200 hover:border-lime-300",
                  rose: "bg-rose-50 border-rose-200 hover:border-rose-300",
                  sky: "bg-sky-50 border-sky-200 hover:border-sky-300",
                  teal: "bg-teal-50 border-teal-200 hover:border-teal-300",
                  orange: "bg-orange-50 border-orange-200 hover:border-orange-300",
                  gray: "bg-gray-50 border-gray-200 hover:border-gray-300",
                }[style.color] || "bg-white border-gray-200 hover:border-gray-300"

              const badgeClass =
                {
                  amber: "bg-amber-100 text-amber-700 border-amber-200",
                  blue: "bg-blue-100 text-blue-700 border-blue-200",
                  pink: "bg-pink-100 text-pink-700 border-pink-200",
                  green: "bg-green-100 text-green-700 border-green-200",
                  indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
                  slate: "bg-slate-100 text-slate-700 border-slate-200",
                  emerald: "bg-emerald-100 text-emerald-700 border-emerald-200",
                  cyan: "bg-cyan-100 text-cyan-700 border-cyan-200",
                  lime: "bg-lime-100 text-lime-700 border-lime-200",
                  rose: "bg-rose-100 text-rose-700 border-rose-200",
                  sky: "bg-sky-100 text-sky-700 border-sky-200",
                  teal: "bg-teal-100 text-teal-700 border-teal-200",
                  orange: "bg-orange-100 text-orange-700 border-orange-200",
                  gray: "bg-gray-100 text-gray-700 border-gray-200",
                }[style.color] || "bg-gray-100 text-gray-700 border-gray-200"

              return (
                <Card
                  key={plan.id}
                  className={`overflow-hidden hover:shadow-md transition-all duration-300 cursor-pointer transform hover:-translate-y-1 ${colorClass}`}
                  onClick={() => setSelectedPlan(plan)}
                >
                  <CardContent className="p-0">
                    <div className="aspect-video bg-gray-100 relative">
                      <img
                        src={getCategoryImage(plan.category || "Other")}
                        alt={plan.title}
                        className="w-full h-full object-cover"
                      />
                      <Badge className={`absolute top-2 right-2 ${badgeClass}`}>
                        {style.emoji} {normalizeCategory(plan.category)}
                      </Badge>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-lg text-gray-800 line-clamp-1">{plan.title}</h3>

                      <div className="mt-2 space-y-1">
                        <p className="text-gray-600 text-sm flex items-center">
                          <MapPin className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                          <span className="line-clamp-1">{plan.location}</span>
                        </p>

                        {plan.time && (
                          <>
                            <p className="text-gray-600 text-sm flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                              <span>{format(parseISO(plan.time), "EEE, MMM d, yyyy")}</span>
                            </p>
                            <p className="text-gray-600 text-sm flex items-center">
                              <Clock className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                              <span>{format(parseISO(plan.time), "h:mm a")}</span>
                            </p>
                          </>
                        )}

                        <p className="text-gray-600 text-sm flex items-center">
                          <DollarSign className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                          <span>
                            {plan.cost === 0 ? (
                              <span className="text-green-600 font-medium">Free</span>
                            ) : plan.cost ? (
                              `$${plan.cost.toFixed(2)}`
                            ) : (
                              "Price not specified"
                            )}
                          </span>
                        </p>
                      </div>

                      <div className="mt-4 flex justify-end">
                        <Button variant="ghost" size="sm" className="text-[#9b7cb0] hover:text-[#8a6d9e] p-0">
                          View Details <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPlans.map((plan) => {
              const style = getCategoryStyle(plan.category || "Other")
              const colorClass =
                {
                  amber: "bg-amber-50 border-amber-200 hover:border-amber-300",
                  blue: "bg-blue-50 border-blue-200 hover:border-blue-300",
                  pink: "bg-pink-50 border-pink-200 hover:border-pink-300",
                  green: "bg-green-50 border-green-200 hover:border-green-300",
                  indigo: "bg-indigo-50 border-indigo-200 hover:border-indigo-300",
                  slate: "bg-slate-50 border-slate-200 hover:border-slate-300",
                  emerald: "bg-emerald-50 border-emerald-200 hover:border-emerald-300",
                  cyan: "bg-cyan-50 border-cyan-200 hover:border-cyan-300",
                  lime: "bg-lime-50 border-lime-200 hover:border-lime-300",
                  rose: "bg-rose-50 border-rose-200 hover:border-rose-300",
                  sky: "bg-sky-50 border-sky-200 hover:border-sky-300",
                  teal: "bg-teal-50 border-teal-200 hover:border-teal-300",
                  orange: "bg-orange-50 border-orange-200 hover:border-orange-300",
                  gray: "bg-gray-50 border-gray-200 hover:border-gray-300",
                }[style.color] || "bg-white border-gray-200 hover:border-gray-300"

              const badgeClass =
                {
                  amber: "bg-amber-100 text-amber-700 border-amber-200",
                  blue: "bg-blue-100 text-blue-700 border-blue-200",
                  pink: "bg-pink-100 text-pink-700 border-pink-200",
                  green: "bg-green-100 text-green-700 border-green-200",
                  indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
                  slate: "bg-slate-100 text-slate-700 border-slate-200",
                  emerald: "bg-emerald-100 text-emerald-700 border-emerald-200",
                  cyan: "bg-cyan-100 text-cyan-700 border-cyan-200",
                  lime: "bg-lime-100 text-lime-700 border-lime-200",
                  rose: "bg-rose-100 text-rose-700 border-rose-200",
                  sky: "bg-sky-100 text-sky-700 border-sky-200",
                  teal: "bg-teal-100 text-teal-700 border-teal-200",
                  orange: "bg-orange-100 text-orange-700 border-orange-200",
                  gray: "bg-gray-100 text-gray-700 border-gray-200",
                }[style.color] || "bg-gray-100 text-gray-700 border-gray-200"

              return (
                <Card
                  key={plan.id}
                  className={`overflow-hidden hover:shadow-md transition-all duration-300 cursor-pointer ${colorClass}`}
                  onClick={() => setSelectedPlan(plan)}
                >
                  <CardContent className="p-0">
                    <div className="flex flex-col sm:flex-row">
                      <div className="sm:w-48 h-32 bg-gray-100 flex-shrink-0 relative">
                        <img
                          src={getCategoryImage(plan.category || "Other")}
                          alt={plan.title}
                          className="w-full h-full object-cover"
                        />
                        <Badge className={`absolute top-2 right-2 ${badgeClass}`}>
                          {style.emoji} {normalizeCategory(plan.category)}
                        </Badge>
                      </div>
                      <div className="p-4 flex-1">
                        <h3 className="font-bold text-lg text-gray-800">{plan.title}</h3>

                        <div className="mt-2 space-y-1">
                          <p className="text-gray-600 text-sm flex items-center">
                            <MapPin className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                            {plan.location}
                          </p>

                          {plan.time && (
                            <>
                              <p className="text-gray-600 text-sm flex items-center">
                                <Calendar className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                                <span>{format(parseISO(plan.time), "EEE, MMM d, yyyy")}</span>
                              </p>
                              <p className="text-gray-600 text-sm flex items-center">
                                <Clock className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                                <span>{format(parseISO(plan.time), "h:mm a")}</span>
                              </p>
                            </>
                          )}

                          <p className="text-gray-600 text-sm flex items-center">
                            <DollarSign className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
                            <span>
                              {plan.cost === 0 ? (
                                <span className="text-green-600 font-medium">Free</span>
                              ) : plan.cost ? (
                                `$${plan.cost.toFixed(2)}`
                              ) : (
                                "Price not specified"
                              )}
                            </span>
                          </p>
                        </div>

                        <div className="mt-4 flex justify-end">
                          <Button variant="ghost" size="sm" className="text-[#9b7cb0] hover:text-[#8a6d9e] p-0">
                            View Details <ChevronRight className="h-4 w-4 ml-1" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Plan Detail Dialog */}
      {selectedPlan && (
        <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}
    </div>
  )
}

// All available categories
const categories = [
  { name: "Food", emoji: "🍔" },
  { name: "Sports", emoji: "⚽" },
  { name: "Entertainment", emoji: "🎵" },
  { name: "Social", emoji: "🎉" },
  { name: "Education", emoji: "📚" },
  { name: "Business", emoji: "💼" },
  { name: "Travel", emoji: "✈️" },
  { name: "Video Games", emoji: "🎮" },
  { name: "Outdoors", emoji: "🏞️" },
  { name: "Arts & Culture", emoji: "🎨" },
  { name: "Nightlife", emoji: "🌃" },
  { name: "Health & Wellness", emoji: "🧘" },
  { name: "Technology", emoji: "💻" },
  { name: "Community", emoji: "👥" },
  { name: "Other", emoji: "📌" },
]
