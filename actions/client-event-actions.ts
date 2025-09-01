"use client"

import { createClientSupabaseClient } from "@/lib/supabase-client"

// Client-side version of acceptEventRequest
export async function acceptEventRequestClient(requestId: string, hostId: string) {
  if (!requestId || !hostId) {
    throw new Error("Request ID and host ID are required")
  }

  try {
    const supabase = createClientSupabaseClient()

    // Get the request details
    const { data: request, error: requestError } = await supabase
      .from("event_requests")
      .select("*, plans(*)")
      .eq("id", requestId)
      .single()

    if (requestError) {
      console.error("Error fetching request:", requestError)
      throw new Error("Failed to fetch request details")
    }

    // Verify that the host is the owner of the plan
    if (request.plans.user_id !== hostId) {
      throw new Error("You are not authorized to accept this request")
    }

    // Check if the request is already accepted
    if (request.status === "accepted") {
      return { message: "This request has already been accepted" }
    }

    // Check if the event has reached its maximum participants
    if (request.plans.max_participants !== null) {
      // Count current participants
      const { count: participantCount, error: countError } = await supabase
        .from("event_participants")
        .select("*", { count: "exact", head: true })
        .eq("plan_id", request.plan_id)

      if (countError) {
        console.error("Error counting participants:", countError)
        throw new Error("Failed to check event capacity")
      }

      // Check if the event is full
      if (participantCount !== null && participantCount >= request.plans.max_participants) {
        // Update the request status to rejected
        await supabase.from("event_requests").update({ status: "rejected" }).eq("id", requestId)
        return { message: "This event is already full" }
      }
    }

    // Update the request status
    const { error: updateError } = await supabase
      .from("event_requests")
      .update({ status: "accepted" })
      .eq("id", requestId)

    if (updateError) {
      console.error("Error updating request:", updateError)
      throw new Error("Failed to update request")
    }

    // Add the user as a participant
    const { error: participantError } = await supabase.from("event_participants").insert([
      {
        plan_id: request.plan_id,
        user_id: request.user_id,
      },
    ])

    if (participantError) {
      console.error("Error adding participant:", participantError)
      // Rollback the request status update
      await supabase.from("event_requests").update({ status: "pending" }).eq("id", requestId)
      throw new Error("Failed to add participant")
    }

    // Create a notification for the requester
    try {
      await supabase.from("notifications").insert([
        {
          user_id: request.user_id,
          type: "request_accepted",
          title: "Request Accepted",
          message: `Your request to join "${request.plans.title}" has been accepted!`,
          plan_id: request.plan_id,
          data: {
            planTitle: request.plans.title,
            planTime: request.plans.time,
            planLocation: request.plans.location,
          },
          read: false,
        },
      ])
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue anyway, as the request was accepted successfully
    }

    return { message: "Request accepted successfully" }
  } catch (error) {
    console.error("Error in acceptEventRequestClient:", error)
    throw error
  }
}

// Client-side version of rejectEventRequest
export async function rejectEventRequestClient(requestId: string, hostId: string) {
  if (!requestId || !hostId) {
    throw new Error("Request ID and host ID are required")
  }

  try {
    const supabase = createClientSupabaseClient()

    // Get the request details
    const { data: request, error: requestError } = await supabase
      .from("event_requests")
      .select("*, plans(*)")
      .eq("id", requestId)
      .single()

    if (requestError) {
      console.error("Error fetching request:", requestError)
      throw new Error("Failed to fetch request details")
    }

    // Verify that the host is the owner of the plan
    if (request.plans.user_id !== hostId) {
      throw new Error("You are not authorized to reject this request")
    }

    // Check if the request is already rejected
    if (request.status === "rejected") {
      return { message: "This request has already been rejected" }
    }

    // Update the request status
    const { error } = await supabase.from("event_requests").update({ status: "rejected" }).eq("id", requestId)

    if (error) {
      console.error("Error rejecting request:", error)
      throw new Error("Failed to reject request")
    }

    // Create a notification for the requester
    try {
      await supabase.from("notifications").insert([
        {
          user_id: request.user_id,
          type: "request_rejected",
          title: "Request Rejected",
          message: `Your request to join "${request.plans.title}" has been declined.`,
          plan_id: request.plan_id,
          data: {
            planTitle: request.plans.title,
          },
          read: false,
        },
      ])
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue anyway, as the request was rejected successfully
    }

    return { message: "Request rejected successfully" }
  } catch (error) {
    console.error("Error in rejectEventRequestClient:", error)
    throw error
  }
}
