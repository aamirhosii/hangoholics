"use client"

import { useState, useEffect } from "react"
import { useParams, notFound } from "next/navigation"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import type { Database } from "@/lib/database.types"

export default function PlanPage() {
  const params = useParams()
  const planId = params?.id as string
  const [plan, setPlan] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!planId) {
      setError(true)
      setLoading(false)
      return
    }

    const fetchPlan = async () => {
      try {
        // Use the client supabase instance instead
        const supabase = createClientComponentClient<Database>()

        const { data, error } = await supabase.from("plans").select("*").eq("id", planId).single()

        if (error || !data) {
          setError(true)
        } else {
          setPlan(data)

          // Record view on client side
          try {
            // Get session ID from localStorage or create a new one
            const sessionId = localStorage.getItem("plan_view_session") || undefined

            console.log(`[PLAN PAGE] Recording view for plan: ${planId}`)

            // Record the view analytics
            const response = await fetch(
              `/api/analytics/record-view?planId=${planId}${sessionId ? `&sessionId=${sessionId}` : ""}`,
              {
                method: "POST",
              },
            )

            if (!response.ok) {
              const errorData = await response.json()
              console.error(`[PLAN PAGE] Error recording view:`, errorData)
              throw new Error(errorData.error || "Failed to record view")
            }

            const data = await response.json()
            console.log(`[PLAN PAGE] View recorded successfully:`, data)

            // Store session ID for future views
            if (data.sessionId) {
              localStorage.setItem("plan_view_session", data.sessionId)
            }
          } catch (err) {
            console.error("[PLAN PAGE] Failed to record view", err)
          }
        }
      } catch (err) {
        console.error("Error fetching plan:", err)
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchPlan()
  }, [planId])

  if (error) {
    return notFound()
  }

  return (
    <div className="container mx-auto py-12">
      {loading ? (
        <PlanDetailSkeleton />
      ) : (
        <div className="max-w-3xl mx-auto">
          <PlanDetailDialog plan={plan} isOpen={true} onClose={() => {}} isStatic={true} />
        </div>
      )}
    </div>
  )
}

// Skeleton loading state for plan details
function PlanDetailSkeleton() {
  return (
    <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
      <div className="p-8 space-y-6">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="flex space-x-4 pt-4">
          <Skeleton className="h-10 w-24 rounded-md" />
          <Skeleton className="h-10 w-24 rounded-md" />
        </div>
      </div>
    </div>
  )
}
