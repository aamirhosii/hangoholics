"use client"

import { createClientSupabaseClient } from "@/lib/supabase-client"
import type { Plan } from "@/lib/types"

// Get hot plans for client-side components
export async function getHotPlansClient(period: "daily" | "weekly" | "monthly" = "weekly", limit = 5) {
  try {
    const supabase = createClientSupabaseClient()

    const scoreColumn = `${period}_hotness_score`

    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .is("canceled_at", null)
      .eq("verify_status", true)
      .gt(scoreColumn, 0) // Only get plans with a score greater than 0
      .order(scoreColumn, { ascending: false })
      .limit(limit)

    if (error) throw error

    return { plans: data as Plan[] }
  } catch (error) {
    console.error(`Error fetching ${period} hot plans:`, error)
    return { error: `Failed to fetch ${period} hot plans`, plans: [] }
  }
}

// Export the original function name for backward compatibility
export const getClientHotPlans = getHotPlansClient

// Client-side analytics actions
export async function recordClientPlanInteraction(
  planId: string,
  interactionType: "view" | "click" | "request" | "join_request" = "view",
  sessionId?: string,
) {
  if (!planId) return { error: "Plan ID is required" }

  try {
    console.log(`[CLIENT ANALYTICS] Recording ${interactionType} for plan: ${planId}`)

    // Get session ID from localStorage or create a new one
    const storedSessionId = sessionId || localStorage.getItem("plan_view_session") || undefined

    // Build the URL with query parameters
    const url = `/api/analytics/record-view?planId=${planId}${storedSessionId ? `&sessionId=${storedSessionId}` : ""}`

    // Make the request
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error(`[CLIENT ANALYTICS] Error response:`, errorData)
      return { error: errorData.error || "Failed to record interaction" }
    }

    const data = await response.json()

    // Store session ID for future views
    if (data.sessionId) {
      localStorage.setItem("plan_view_session", data.sessionId)
      console.log(`[CLIENT ANALYTICS] Stored session ID: ${data.sessionId}`)
    }

    console.log(`[CLIENT ANALYTICS] Successfully recorded ${interactionType}:`, data)
    return data
  } catch (error) {
    console.error(`[CLIENT ANALYTICS] Error recording ${interactionType}:`, error)
    return { error: "Failed to record interaction" }
  }
}

// Convenience wrapper for recording views specifically
export async function recordPlanView(planId: string) {
  return recordClientPlanInteraction(planId, "view")
}

// Record a plan view from the client side
export async function recordClientPlanView(planId: string) {
  if (!planId) return { error: "Plan ID is required" }

  try {
    console.log("Recording view for plan:", planId)

    // Make a direct fetch call to the API endpoint
    const response = await fetch(`/api/analytics/record-view?planId=${planId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })

    // Check if the response is JSON
    const contentType = response.headers.get("content-type")
    if (!contentType || !contentType.includes("application/json")) {
      console.error("Non-JSON response received:", await response.text())
      return { error: "Server returned non-JSON response" }
    }

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || "Failed to record view")
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error("Error recording plan view:", error)
    return { error: "Failed to record view" }
  }
}

// Alias for backward compatibility
export const recordPlanInteractionClient = recordClientPlanInteraction
