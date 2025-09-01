"use server"

import { createServerSupabaseClient } from "@/lib/supabase-server"
import type { Plan } from "@/lib/types"
import { calculateDistance, NEARBY_DISTANCE_THRESHOLD } from "@/utils/distance"

// Client-safe function to check if user is following anyone
export async function isFollowingAnyone() {
  try {
    const supabase = createServerSupabaseClient()

    // Get the current user
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return { following: false }
    }

    const userId = session.user.id

    // Check if the user is following anyone
    const { count, error } = await supabase
      .from("user_follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", userId)

    if (error) {
      console.error("Error checking follows:", error)
      return { following: false }
    }

    return { following: count > 0 }
  } catch (err) {
    console.error("Error in isFollowingAnyone:", err)
    return { following: false }
  }
}

export async function getFollowingUserPlans(): Promise<Plan[]> {
  try {
    const supabase = createServerSupabaseClient()

    // Get current user session
    const { data: sessionData } = await supabase.auth.getSession()
    if (!sessionData.session) {
      return []
    }

    const currentUserId = sessionData.session.user.id

    // Get IDs of users the current user is following
    const { data: followingData, error: followingError } = await supabase
      .from("user_follows")
      .select("following_id")
      .eq("follower_id", currentUserId)

    if (followingError) {
      console.error("Error fetching following data:", followingError)
      return []
    }

    if (!followingData || followingData.length === 0) {
      console.log("No followed users found")
      return []
    }

    // Extract the user IDs
    const followingIds = followingData.map((follow) => follow.following_id)
    console.log("Following IDs:", followingIds)

    // Get plans created by followed users
    const { data: plans, error: plansError } = await supabase
      .from("plans")
      .select("*")
      .in("user_id", followingIds)
      .is("canceled_at", null) // Exclude canceled plans
      .order("created_at", { ascending: false })

    if (plansError) {
      console.error("Error fetching following users' plans:", plansError)
      return []
    }

    console.log(`Found ${plans?.length || 0} plans from followed users`)
    return plans || []
  } catch (error) {
    console.error("Error in getFollowingUserPlans:", error)
    return []
  }
}

// Update the getUpcomingPlans function to properly filter for future dates

// Find the getUpcomingPlans function and replace it with this implementation:
export async function getUpcomingPlans(userId: string | null, limit = 5) {
  const supabase = createServerSupabaseClient()

  // Get current date in ISO format for proper comparison
  const today = new Date()
  const todayISO = today.toISOString()

  try {
    let query = supabase
      .from("plans")
      .select("*")
      .gte("time", todayISO) // Only get plans with dates >= now
      .is("canceled_at", null) // Exclude canceled plans
      .order("time", { ascending: true })
      .limit(limit)

    // If user is logged in, exclude their plans
    if (userId) {
      query = query.neq("user_id", userId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching upcoming plans:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getUpcomingPlans:", error)
    return []
  }
}

// Update the getNearbyPlans function to use the constant and be more explicit

// Find the getNearbyPlans function and update it to use the constant:

export async function getNearbyPlans(userLatitude: number | null, userLongitude: number | null, limit = 5) {
  const supabase = createServerSupabaseClient()

  try {
    // If user location is not available, return empty array
    if (userLatitude === null || userLongitude === null) {
      return []
    }

    // Get all non-canceled plans
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .is("canceled_at", null)
      .not("latitude", "is", null)
      .not("longitude", "is", null)
      .order("time", { ascending: true })

    if (error) {
      console.error("Error fetching nearby plans:", error)
      return []
    }

    // Filter plans by distance and add distance property
    const nearbyPlans = data
      .map((plan) => {
        const distance = calculateDistance(userLatitude, userLongitude, plan.latitude, plan.longitude)
        return { ...plan, distance }
      })
      .filter((plan) => plan.distance !== null && plan.distance <= NEARBY_DISTANCE_THRESHOLD)
      .sort((a, b) => (a.distance || 0) - (b.distance || 0))
      .slice(0, limit)

    return nearbyPlans
  } catch (error) {
    console.error("Error in getNearbyPlans:", error)
    return []
  }
}
