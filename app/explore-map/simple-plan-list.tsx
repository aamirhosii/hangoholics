"use client"

import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import type { Plan } from "@/lib/types"
import { Loader2, RefreshCw, MapPin, Calendar, Clock, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { useInterval } from "@/hooks/use-interval"
import { Badge } from "@/components/ui/badge"

export function SimplePlanList() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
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

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }

  // Format time for display
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 text-pink-600 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">{error}</p>
        <Button onClick={handleRefresh} className="bg-pink-600 hover:bg-pink-700">
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <p className="text-gray-600">
          Showing {plans.length} plans • Last updated: {lastUpdated.toLocaleTimeString()}
        </p>
        <div className="flex gap-2">
          <Button
            onClick={handleRefresh}
            variant="outline"
            size="sm"
            className="bg-white text-gray-800"
            disabled={isRefreshing}
          >
            {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Refresh
          </Button>
          <Button
            onClick={() => router.push("/feed")}
            variant="default"
            size="sm"
            className="bg-pink-600 hover:bg-pink-700 text-white"
          >
            Back to Feed
          </Button>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-500">No plans with location data available.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handlePlanClick(plan)}
            >
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-gray-900 line-clamp-1">{plan.title}</h3>
                  <Badge className="bg-pink-100 text-pink-800 hover:bg-pink-200">{plan.category}</Badge>
                </div>

                <div className="flex items-start gap-2 text-gray-600 mb-2">
                  <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <p className="line-clamp-1">{plan.location}</p>
                </div>

                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <Calendar className="h-4 w-4 flex-shrink-0" />
                  <p>{formatDate(plan.time)}</p>
                </div>

                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="h-4 w-4 flex-shrink-0" />
                  <p>{formatTime(plan.time)}</p>
                </div>

                {plan.max_attendees && (
                  <div className="flex items-center gap-2 text-gray-600 mt-2">
                    <Users className="h-4 w-4 flex-shrink-0" />
                    <p>{plan.max_attendees} max attendees</p>
                  </div>
                )}
              </div>

              {plan.description && (
                <div className="px-4 pb-4">
                  <p className="text-gray-600 text-sm line-clamp-2">{plan.description}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Plan Detail Dialog */}
      {selectedPlan && (
        <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}
    </div>
  )
}
