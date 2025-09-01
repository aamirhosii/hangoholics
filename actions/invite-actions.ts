"use server"

import { createServerActionClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"

// Search for users by name, username, or email
export async function searchUsers(query: string, currentUserId: string) {
  if (!query || query.length < 2) {
    return { users: [] }
  }

  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user) {
    return { error: "Unauthorized" }
  }

  try {
    // Search for users matching the query
    const { data, error } = await supabase
      .from("users")
      .select("id, name, username, email, profile_picture")
      .or(`name.ilike.%${query}%,username.ilike.%${query}%,email.ilike.%${query}%`)
      .neq("id", currentUserId) // Exclude the current user
      .limit(10)

    if (error) {
      console.error("Error searching users:", error)
      return { error: "Failed to search users" }
    }

    return { users: data }
  } catch (error) {
    console.error("Error in searchUsers:", error)
    return { error: "An unexpected error occurred" }
  }
}

// Send an invitation to a user for a plan
export async function sendPlanInvite(planId: string, senderId: string, recipientId: string) {
  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user || session.session.user.id !== senderId) {
    return { error: "Unauthorized" }
  }

  try {
    // Check if the plan exists and the sender is the owner
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, user_id, visibility")
      .eq("id", planId)
      .single()

    if (planError || !plan) {
      return { error: "Plan not found" }
    }

    if (plan.user_id !== senderId) {
      return { error: "Only the plan owner can send invites" }
    }

    if (plan.visibility !== "private") {
      return { error: "Invites can only be sent for private plans" }
    }

    // Check if an invite already exists
    const { data: existingInvite, error: inviteError } = await supabase
      .from("plan_invites")
      .select("id, status")
      .eq("plan_id", planId)
      .eq("recipient_id", recipientId)
      .maybeSingle()

    if (inviteError) {
      console.error("Error checking existing invite:", inviteError)
      return { error: "Failed to check existing invites" }
    }

    if (existingInvite) {
      if (existingInvite.status === "accepted") {
        return { error: "User is already a member of this plan" }
      } else if (existingInvite.status === "pending") {
        return { error: "An invitation has already been sent to this user" }
      } else {
        // If declined, we can send a new invite by updating the existing one
        const { error: updateError } = await supabase
          .from("plan_invites")
          .update({ status: "pending", updated_at: new Date().toISOString() })
          .eq("id", existingInvite.id)

        if (updateError) {
          console.error("Error updating invite:", updateError)
          return { error: "Failed to send invitation" }
        }

        revalidatePath(`/plan/${planId}/invite`)
        return { success: true }
      }
    }

    // Create a new invitation
    const { error: createError } = await supabase.from("plan_invites").insert({
      plan_id: planId,
      sender_id: senderId,
      recipient_id: recipientId,
      status: "pending",
    })

    if (createError) {
      console.error("Error creating invite:", createError)
      return { error: "Failed to send invitation" }
    }

    // Create a notification for the recipient
    try {
      // Get plan and sender details for the notification
      const { data: planData } = await supabase.from("plans").select("title").eq("id", planId).single()

      const { data: senderData } = await supabase.from("users").select("name, username").eq("id", senderId).single()

      if (planData && senderData) {
        const senderName = senderData.name || senderData.username || "Someone"
        const planTitle = planData.title

        // Import the createNotification function
        const { createNotification } = await import("@/actions/notification-actions")

        // Create the notification
        await createNotification({
          userId: recipientId,
          type: "plan_invite",
          title: "New Plan Invitation",
          message: `${senderName} invited you to "${planTitle}"`,
          data: { planId, senderId },
          link: `/plan/${planId}`,
        })
      }
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue anyway, the invite was created successfully
    }

    revalidatePath(`/plan/${planId}/invite`)
    return { success: true }
  } catch (error) {
    console.error("Error in sendPlanInvite:", error)
    return { error: "An unexpected error occurred" }
  }
}

// Get all invites for a specific plan
export async function getPlanInvites(planId: string, userId: string) {
  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user) {
    return { error: "Unauthorized" }
  }

  try {
    // Check if the user is the plan owner
    const { data: plan, error: planError } = await supabase.from("plans").select("user_id").eq("id", planId).single()

    if (planError || !plan || plan.user_id !== userId) {
      return { error: "Unauthorized" }
    }

    // Get all invites for the plan with user details
    const { data, error } = await supabase
      .from("plan_invites")
      .select(`
        id, 
        status, 
        created_at, 
        updated_at,
        recipient:recipient_id (id, name, username, email, profile_picture)
      `)
      .eq("plan_id", planId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching plan invites:", error)
      return { error: "Failed to fetch invites" }
    }

    return { invites: data }
  } catch (error) {
    console.error("Error in getPlanInvites:", error)
    return { error: "An unexpected error occurred" }
  }
}

// Get all pending invites for the current user
export async function getUserPendingInvites(userId: string) {
  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user || session.session.user.id !== userId) {
    return { error: "Unauthorized" }
  }

  try {
    // Get all pending invites for the user with plan and sender details
    const { data, error } = await supabase
      .from("plan_invites")
      .select(`
        id, 
        created_at,
        plan:plan_id (id, title, description, location, start_date, end_date, image_url),
        sender:sender_id (id, name, username, profile_picture)
      `)
      .eq("recipient_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching user invites:", error)
      return { error: "Failed to fetch invites" }
    }

    return { invites: data }
  } catch (error) {
    console.error("Error in getUserPendingInvites:", error)
    return { error: "An unexpected error occurred" }
  }
}

// Respond to an invitation (accept or decline)
export async function respondToInvite(inviteId: string, userId: string, response: "accepted" | "declined") {
  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user || session.session.user.id !== userId) {
    return { error: "Unauthorized" }
  }

  try {
    // Get the invite to verify the recipient
    const { data: invite, error: inviteError } = await supabase
      .from("plan_invites")
      .select("id, plan_id, recipient_id, status")
      .eq("id", inviteId)
      .single()

    if (inviteError || !invite) {
      return { error: "Invitation not found" }
    }

    if (invite.recipient_id !== userId) {
      return { error: "You are not authorized to respond to this invitation" }
    }

    if (invite.status !== "pending") {
      return { error: "This invitation has already been processed" }
    }

    // Update the invitation status
    const { error: updateError } = await supabase
      .from("plan_invites")
      .update({
        status: response,
        updated_at: new Date().toISOString(),
      })
      .eq("id", inviteId)

    if (updateError) {
      console.error("Error updating invite:", updateError)
      return { error: "Failed to respond to invitation" }
    }

    // Create a notification for the plan owner
    try {
      // Get plan, sender and recipient details for the notification
      const { data: inviteData } = await supabase
        .from("plan_invites")
        .select("plan_id, sender_id, plan:plan_id(title, user_id)")
        .eq("id", inviteId)
        .single()

      const { data: userData } = await supabase.from("users").select("name, username").eq("id", userId).single()

      if (inviteData && userData && inviteData.plan) {
        const planOwnerId = inviteData.plan.user_id
        const userName = userData.name || userData.username || "Someone"
        const planTitle = inviteData.plan.title

        // Import the createNotification function
        const { createNotification } = await import("@/actions/notification-actions")

        // Create the notification
        await createNotification({
          userId: planOwnerId,
          type: response === "accepted" ? "plan_invite_accepted" : "plan_invite_declined",
          title: response === "accepted" ? "Invitation Accepted" : "Invitation Declined",
          message: `${userName} has ${response} your invitation to "${planTitle}"`,
          data: { planId: inviteData.plan_id, userId },
          link: `/plan/${inviteData.plan_id}`,
        })
      }
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue anyway, the response was recorded successfully
    }

    // If accepted, add the user as a participant to the plan
    if (response === "accepted") {
      const { error: participantError } = await supabase.from("event_participants").insert({
        user_id: userId,
        plan_id: invite.plan_id,
        joined_at: new Date().toISOString(),
      })

      if (participantError) {
        console.error("Error adding participant:", participantError)
        // We still consider the invite accepted even if adding as participant fails
      }
    }

    revalidatePath("/my-plans")
    revalidatePath(`/plan/${invite.plan_id}`)
    return { success: true }
  } catch (error) {
    console.error("Error in respondToInvite:", error)
    return { error: "An unexpected error occurred" }
  }
}

// Cancel an invitation (only for plan owner)
export async function cancelInvite(inviteId: string, userId: string) {
  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user || session.session.user.id !== userId) {
    return { error: "Unauthorized" }
  }

  try {
    // Get the invite with plan details to verify ownership
    const { data: invite, error: inviteError } = await supabase
      .from("plan_invites")
      .select("id, plan_id, plan:plan_id(user_id)")
      .eq("id", inviteId)
      .single()

    if (inviteError || !invite) {
      return { error: "Invitation not found" }
    }

    if (invite.plan.user_id !== userId) {
      return { error: "Only the plan owner can cancel invitations" }
    }

    // Delete the invitation
    const { error: deleteError } = await supabase.from("plan_invites").delete().eq("id", inviteId)

    if (deleteError) {
      console.error("Error deleting invite:", deleteError)
      return { error: "Failed to cancel invitation" }
    }

    revalidatePath(`/plan/${invite.plan_id}/invite`)
    return { success: true }
  } catch (error) {
    console.error("Error in cancelInvite:", error)
    return { error: "An unexpected error occurred" }
  }
}

// Add this function after the other functions in the file
// Cancel an invitation (only for plan owner)
export async function cancelPlanInvite(inviteId: string) {
  const supabase = createServerActionClient({ cookies })

  // Verify the user is authenticated
  const { data: session } = await supabase.auth.getSession()
  if (!session?.session?.user) {
    return { error: "Unauthorized" }
  }

  try {
    // Get the invite with plan details to verify ownership
    const { data: invite, error: inviteError } = await supabase
      .from("plan_invites")
      .select("id, plan_id, plan:plan_id(user_id)")
      .eq("id", inviteId)
      .single()

    if (inviteError || !invite) {
      return { error: "Invitation not found" }
    }

    if (invite.plan.user_id !== session.session.user.id) {
      return { error: "Only the plan owner can cancel invitations" }
    }

    // Delete the invitation
    const { error: deleteError } = await supabase.from("plan_invites").delete().eq("id", inviteId)

    if (deleteError) {
      console.error("Error deleting invite:", deleteError)
      return { error: "Failed to cancel invitation" }
    }

    revalidatePath(`/plan/${invite.plan_id}/invite`)
    return { success: true }
  } catch (error) {
    console.error("Error in cancelPlanInvite:", error)
    return { error: "An unexpected error occurred" }
  }
}
