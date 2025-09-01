"use client"

import { createClientSupabaseClient } from "@/lib/supabase"

// Get plan participants in a client-safe way
export async function getClientPlanParticipants(planId: string) {
  try {
    const supabase = createClientSupabaseClient()

    const { data, error } = await supabase
      .from("event_participants")
      .select(`
        id,
        user_id,
        plan_id,
        joined_at,
        users (
          id,
          name,
          email,
          username,
          profile_picture
        )
      `)
      .eq("plan_id", planId)

    if (error) {
      console.error("Error fetching participants:", error)
      return []
    }

    return data || []
  } catch (err) {
    console.error("Error in getClientPlanParticipants:", err)
    return []
  }
}

// Check user request status in a client-safe way
export async function checkClientUserRequestStatus(planId: string, userId: string) {
  try {
    const supabase = createClientSupabaseClient()

    // First check if user is already a participant
    const { data: participantData, error: participantError } = await supabase
      .from("event_participants")
      .select("id")
      .eq("plan_id", planId)
      .eq("user_id", userId)
      .maybeSingle()

    if (participantError) {
      console.error("Error checking participant status:", participantError)
      return { status: "none" }
    }

    if (participantData) {
      return { status: "participant" }
    }

    // Then check if there's a pending request
    const { data: requestData, error: requestError } = await supabase
      .from("event_requests")
      .select("status")
      .eq("plan_id", planId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .maybeSingle()

    if (requestError) {
      console.error("Error checking request status:", requestError)
      return { status: "none" }
    }

    if (requestData) {
      return { status: requestData.status }
    }

    return { status: "none" }
  } catch (err) {
    console.error("Error in checkClientUserRequestStatus:", err)
    return { status: "none" }
  }
}

// Check if the current user is following anyone
export async function isClientFollowingAnyone() {
  try {
    const supabase = createClientSupabaseClient()

    // Get the current user's session
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session?.user?.id) {
      return false
    }

    // Check if the user is following anyone
    const { data, error, count } = await supabase
      .from("user_follows")
      .select("id", { count: "exact" })
      .eq("follower_id", session.user.id)
      .limit(1)

    if (error) {
      console.error("Error checking following status:", error)
      return false
    }

    return count ? count > 0 : false
  } catch (err) {
    console.error("Error in isClientFollowingAnyone:", err)
    return false
  }
}
