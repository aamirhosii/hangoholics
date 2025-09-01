"use server"

import { createServerSupabaseClient } from "@/lib/supabase-server"
import { revalidatePath } from "next/cache"
import { PLAN_CATEGORIES } from "@/lib/types"
import { createNotification } from "./notification-actions"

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

  // Check if any category in PLAN_CATEGORIES matches (case insensitive)
  const matchedCategory = PLAN_CATEGORIES.find((c) => c.toLowerCase() === lowerCategory)

  if (matchedCategory) {
    return matchedCategory
  }

  // Default to "Other" if no match
  return "Other"
}

export async function createPlan(formData: FormData) {
  const userId = formData.get("userId") as string
  const userName = formData.get("userName") as string

  if (!userId) {
    throw new Error("You must be signed in to create a plan")
  }

  const title = formData.get("title") as string
  const time = formData.get("time") as string
  const location = formData.get("location") as string
  const category = formData.get("category") as string
  const description = formData.get("description") as string
  const maxParticipantsStr = formData.get("maxParticipants") as string
  const costStr = formData.get("cost") as string
  const latitude = formData.get("latitude") as string
  const longitude = formData.get("longitude") as string
  const visibility = (formData.get("visibility") as string) || "public" // Default to public if not specified

  // Validate required fields
  if (!title || !time || !location || !category) {
    throw new Error("Title, time, location, and category are required")
  }

  // Convert maxParticipants to number or null if empty
  const maxParticipants = maxParticipantsStr ? Number.parseInt(maxParticipantsStr, 10) : null

  // Convert cost to number (default to 0 if empty)
  const cost = costStr ? Number.parseFloat(costStr) : 0

  const supabase = createServerSupabaseClient()

  // Normalize the category
  const normalizedCategory = normalizeCategory(category)

  // Create the plan in the database
  const { data, error } = await supabase
    .from("plans")
    .insert([
      {
        title,
        time, // This is now an ISO string from the combined date and time
        location,
        user_id: userId,
        user_name: userName,
        category: normalizedCategory,
        description: description || null,
        max_participants: maxParticipants,
        cost: cost,
        verify_status: false, // Default to false for new plans
        latitude: latitude ? Number.parseFloat(latitude) : null,
        longitude: longitude ? Number.parseFloat(longitude) : null,
        visibility: visibility === "private" ? "private" : "public", // Ensure valid value
      },
    ])
    .select()

  if (error) {
    console.error("Error creating plan:", error)
    throw new Error("Failed to create plan")
  }

  // Only notify followers for public plans
  if (visibility !== "private") {
    try {
      // Get followers to notify them about the new plan
      const { data: followers, error: followersError } = await supabase
        .from("user_follows")
        .select("follower_id")
        .eq("following_id", userId)

      if (!followersError && followers && followers.length > 0) {
        // Notify all followers about the new plan
        for (const follower of followers) {
          try {
            const notificationResult = await createNotification({
              userId: follower.follower_id,
              type: "plan_update",
              title: "New Plan Created",
              message: `${userName} created a new plan: ${title}`,
              planId: data[0].id,
              data: {
                planTitle: title,
                planTime: time,
                planLocation: location,
                creatorName: userName,
              },
            })

            if (!notificationResult.success) {
              console.log("Failed to create notification:", notificationResult.error)
            }
          } catch (notificationError) {
            console.error("Error creating notification:", notificationError)
            // Continue with the next follower
          }
        }
      }
    } catch (notifyError) {
      // Log the error but don't fail the plan creation
      console.error("Error notifying followers:", notifyError)
    }
  }

  revalidatePath("/")
  revalidatePath("/my-plans")
  revalidatePath("/dashboard")

  return data[0]
}

// Make sure the updatePlan function is properly defined as a server action
// and handles the response correctly:

// Add or update this function in the file:
export async function updatePlan(formData: FormData) {
  try {
    const planId = formData.get("planId") as string
    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const time = formData.get("time") as string
    const location = formData.get("location") as string
    const category = formData.get("category") as string
    const maxParticipants = formData.get("maxParticipants") as string

    // Validate required fields
    if (!planId || !title || !time || !location || !category) {
      return { error: "Missing required fields" }
    }

    // Create the Supabase client (server-side)
    const supabase = createServerSupabaseClient()

    // Get the original plan to compare changes
    const { data: originalPlan, error: fetchError } = await supabase.from("plans").select("*").eq("id", planId).single()

    if (fetchError) {
      console.error("Error fetching original plan:", fetchError)
      return { error: fetchError.message }
    }

    // Update the plan in the database
    const { data, error } = await supabase
      .from("plans")
      .update({
        title,
        description,
        time,
        location,
        category,
        max_participants: maxParticipants ? Number.parseInt(maxParticipants) : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", planId)
      .select()
      .single()

    if (error) {
      console.error("Error updating plan:", error)
      return { error: error.message }
    }

    try {
      // Get all participants to notify them about the update
      const { data: participants, error: participantsError } = await supabase
        .from("event_participants")
        .select("user_id")
        .eq("plan_id", planId)

      if (!participantsError && participants && participants.length > 0) {
        // Create a list of changes
        const changes = []
        if (originalPlan.title !== title) changes.push("title")
        if (originalPlan.time !== time) changes.push("time")
        if (originalPlan.location !== location) changes.push("location")
        if (originalPlan.description !== description) changes.push("description")
        if (originalPlan.max_participants !== (maxParticipants ? Number.parseInt(maxParticipants) : null))
          changes.push("max participants")

        if (changes.length > 0) {
          // Notify all participants about the plan update
          for (const participant of participants) {
            // Skip notifying the plan owner
            if (participant.user_id === originalPlan.user_id) continue

            try {
              await createNotification({
                userId: participant.user_id,
                type: "plan_updated",
                title: "Plan Updated",
                message: `The plan "${title}" has been updated. Changes: ${changes.join(", ")}.`,
                planId: planId,
                data: {
                  planTitle: title,
                  planTime: time,
                  planLocation: location,
                  changes: changes,
                },
              })
            } catch (notificationError) {
              console.error("Error creating notification:", notificationError)
              // Continue with the next participant
            }
          }
        }
      }
    } catch (notifyError) {
      // Log the error but don't fail the plan update
      console.error("Error notifying participants:", notifyError)
    }

    return { plan: data }
  } catch (error) {
    console.error("Error in updatePlan action:", error)
    return { error: error instanceof Error ? error.message : "An unknown error occurred" }
  }
}

export async function deletePlan(planId: string, userId: string) {
  if (!planId || !userId) {
    throw new Error("Plan ID and user ID are required")
  }

  console.log("Deleting plan:", planId, "for user:", userId)

  const supabase = createServerSupabaseClient()

  // First, verify that the plan belongs to the user
  const { data: plan, error: fetchError } = await supabase.from("plans").select("user_id").eq("id", planId).single()

  if (fetchError) {
    console.error("Error fetching plan:", fetchError)
    throw new Error("Failed to fetch plan")
  }

  if (!plan || plan.user_id !== userId) {
    console.error("Permission denied. Plan user_id:", plan?.user_id, "Request user_id:", userId)
    throw new Error("You do not have permission to delete this plan")
  }

  // Delete the plan
  const { error: deleteError } = await supabase.from("plans").delete().eq("id", planId)

  if (deleteError) {
    console.error("Error deleting plan:", deleteError)
    throw new Error("Failed to delete plan")
  }

  revalidatePath("/")
  revalidatePath("/my-plans")
  revalidatePath("/dashboard")

  return { success: true }
}

// Add the cancelPlan function
export async function cancelPlan(planId: string, reason: string) {
  const supabase = createServerSupabaseClient()

  // 1. Get all participants for this plan
  const { data: participants } = await supabase.from("event_participants").select("user_id").eq("plan_id", planId)

  // 2. Get plan details
  const { data: plan } = await supabase.from("plans").select("*").eq("id", planId).single()

  if (!plan) {
    throw new Error("Plan not found")
  }

  try {
    // 3. Create notifications for all participants
    if (participants && participants.length > 0) {
      for (const participant of participants) {
        // Skip notifying the plan owner
        if (participant.user_id === plan.user_id) continue

        try {
          await createNotification({
            userId: participant.user_id,
            type: "plan_canceled",
            title: "Plan Canceled",
            message: reason
              ? `The plan "${plan.title}" has been canceled. Reason: ${reason}`
              : `The plan "${plan.title}" has been canceled by the host.`,
            planId: planId,
            data: {
              planTitle: plan.title,
              reason: reason,
            },
            link: `/feed`, // Redirect to feed to find other plans
          })
        } catch (notificationError) {
          console.error("Error creating notification:", notificationError)
          // Continue with the next participant
        }
      }
    }
  } catch (notifyError) {
    // Log the error but don't fail the plan cancellation
    console.error("Error notifying participants:", notifyError)
  }

  // 4. Update plan with canceled_at and canceled_reason
  await supabase
    .from("plans")
    .update({
      canceled_at: new Date().toISOString(),
      canceled_reason: reason || null,
    })
    .eq("id", planId)

  // 5. Revalidate paths
  revalidatePath("/")
  revalidatePath("/my-plans")
  revalidatePath("/dashboard")

  return { success: true }
}

// Add function to update plan verification status (for admin use)
export async function updatePlanVerificationStatus(planId: string, verifyStatus: boolean) {
  if (!planId) {
    throw new Error("Plan ID is required")
  }

  const supabase = createServerSupabaseClient()

  // Update the plan's verification status
  const { data, error } = await supabase
    .from("plans")
    .update({
      verify_status: verifyStatus,
    })
    .eq("id", planId)
    .select()

  if (error) {
    console.error("Error updating plan verification status:", error)
    throw new Error("Failed to update plan verification status")
  }

  revalidatePath("/")
  revalidatePath("/my-plans")
  revalidatePath("/dashboard")
  revalidatePath("/admin/plans") // For future admin panel

  return data[0]
}
