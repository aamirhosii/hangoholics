"use server"

import { createServerSupabaseClient } from "@/lib/supabase-server"
import { createNotification } from "./notification-actions"

export async function followUser(targetUserId: string, currentUserId: string) {
  try {
    const supabase = createServerSupabaseClient()

    // Get the current user's session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) {
      console.error("Error getting session:", sessionError)
      return { error: "Failed to get session", status: "unauthenticated" }
    }

    if (!currentUserId) {
      console.error("No user ID found in session")
      return { error: "You must be logged in to follow users", status: "unauthenticated" }
    }

    // Prevent following yourself
    if (currentUserId === targetUserId) {
      return { error: "You cannot follow yourself", status: "error" }
    }

    // Check if already following
    const { data: existingFollow, error: checkError } = await supabase
      .from("user_follows")
      .select("*")
      .eq("follower_id", currentUserId)
      .eq("following_id", targetUserId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking follow status:", checkError)
      return { error: "Failed to check follow status", status: "error" }
    }

    if (existingFollow) {
      return { error: "You are already following this user", status: "already_following" }
    }

    // Get follower's name for notification
    const { data: followerData, error: followerError } = await supabase
      .from("users")
      .select("name, username")
      .eq("id", currentUserId)
      .single()

    if (followerError) {
      console.error("Error getting follower data:", followerError)
      // Continue anyway, we'll use a generic name
    }

    const followerName = followerData?.name || followerData?.username || "Someone"

    // Create the follow relationship
    const { error } = await supabase.from("user_follows").insert({
      follower_id: currentUserId,
      following_id: targetUserId,
    })

    if (error) {
      console.error("Error following user:", error)
      return { error: "Failed to follow user: " + error.message, status: "error" }
    }

    // Create notification for the target user
    try {
      await createNotification({
        userId: targetUserId,
        type: "new_follower",
        title: "New Follower",
        message: `${followerName} started following you!`,
        data: {
          followerId: currentUserId,
          followerName: followerName,
        },
        link: `/profile/${currentUserId}`, // Add a link to the follower's profile
        // Remove planId parameter since it's causing issues
      })
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue anyway, as the follow was created successfully
    }

    return { success: true, status: "success" }
  } catch (error) {
    console.error("Error in followUser:", error)
    return { error: "An unexpected error occurred", status: "error" }
  }
}

export async function unfollowUser(targetUserId: string, currentUserId: string) {
  try {
    const supabase = createServerSupabaseClient()

    // Get the current user's session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) {
      console.error("Error getting session:", sessionError)
      return { error: "Failed to get session", status: "unauthenticated" }
    }

    if (!currentUserId) {
      console.error("No user ID found in session")
      return { error: "You must be logged in to unfollow users", status: "unauthenticated" }
    }

    // Delete the follow relationship
    const { error } = await supabase
      .from("user_follows")
      .delete()
      .eq("follower_id", currentUserId)
      .eq("following_id", targetUserId)

    if (error) {
      console.error("Error unfollowing user:", error)
      return { error: "Failed to unfollow user: " + error.message, status: "error" }
    }

    return { success: true, status: "success" }
  } catch (error) {
    console.error("Error in unfollowUser:", error)
    return { error: "An unexpected error occurred", status: "error" }
  }
}

export async function checkFollowStatus(targetUserId: string): Promise<{ isFollowing: boolean }> {
  try {
    const supabase = createServerSupabaseClient()

    // Get the current user's session
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (!sessionData.session) {
      return { isFollowing: false } // Not logged in, so can't be following
    }

    const currentUserId = sessionData.session.user.id

    if (!currentUserId) {
      console.error("No user ID found in session")
      return { isFollowing: false }
    }

    // Check if a follow relationship exists
    const { data: existingFollow } = await supabase
      .from("user_follows")
      .select("*")
      .eq("follower_id", currentUserId)
      .eq("following_id", targetUserId)
      .single()

    return { isFollowing: !!existingFollow }
  } catch (error) {
    console.error("Error checking follow status:", error)
    return { isFollowing: false } // Assume not following in case of error
  }
}

export async function getFollowCounts(targetUserId: string): Promise<{ followers: number; following: number }> {
  try {
    const supabase = createServerSupabaseClient()

    // Get follower count
    const { count: followers, error: followersError } = await supabase
      .from("user_follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", targetUserId)

    if (followersError) {
      console.error("Error getting follower count:", followersError)
      throw followersError
    }

    // Get following count
    const { count: following, error: followingError } = await supabase
      .from("user_follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", targetUserId)

    if (followingError) {
      console.error("Error getting following count:", followingError)
      throw followingError
    }

    return { followers: followers || 0, following: following || 0 }
  } catch (error) {
    console.error("Error getting follow counts:", error)
    return { followers: 0, following: 0 }
  }
}
