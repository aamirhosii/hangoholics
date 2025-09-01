"use server"

import { createServerSupabaseClient } from "@/lib/supabase-server"
import { revalidatePath } from "next/cache"
import { createClient } from "@supabase/supabase-js"
import { withNotificationsTable } from "@/lib/notification-helpers" // Fixed import path

export type NotificationType =
  | "new_follower"
  | "plan_update"
  | "event_request"
  | "event_accepted"
  | "event_declined"
  | "new_message"
  | "plan_comment"
  | "plan_like"
  | "plan_verified"
  | "plan_suspended"
  | "user_suspended"
  | "plan_canceled"
  | "plan_invite" // New type for plan invitations
  | "plan_invite_accepted" // New type for accepted invitations
  | "plan_invite_declined" // New type for declined invitations

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string // Changed from 'content' to 'message'
  data?: {
    requesterId?: string
    requesterMessage?: string
    planTitle?: string
    requestId?: string
    [key: string]: any
  }
  read: boolean // Changed from 'is_read' to 'read'
  created_at: string
  updated_at: string // Added this field
  link?: string | null
  related_user_id?: string
  related_plan_id?: string
  related_event_id?: string
  related_conversation_id?: string
  users?: any
}

interface NotificationData {
  userId: string
  type: NotificationType
  title: string
  message: string
  data?: Record<string, any>
  link?: string
  planId?: string // Added planId as an optional parameter
}

// Create an admin client that bypasses RLS
const createAdminClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase credentials for admin client")
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

export async function createNotification(notification: NotificationData) {
  try {
    // Use admin client to bypass RLS
    const adminClient = createAdminClient()

    // Create a notification object with only the fields we know exist
    const notificationData = {
      user_id: notification.userId,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      data: notification.data || {},
      link: notification.link || null,
      read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // Only add related_plan_id if planId is provided
    if (notification.planId) {
      // Check if the column exists before trying to use it
      try {
        const { data: columnInfo, error: columnError } = await adminClient
          .from("notifications")
          .select("related_plan_id")
          .limit(1)

        // If we can query the column, it exists
        if (!columnError) {
          // @ts-ignore - Add the field dynamically
          notificationData.related_plan_id = notification.planId
        }
      } catch (columnCheckError) {
        console.log("related_plan_id column doesn't exist, skipping this field")
      }
    }

    // Insert the notification with only the fields we know exist
    const { data, error } = await adminClient.from("notifications").insert(notificationData).select()

    if (error) {
      console.error("Error creating notification:", error)
      return { success: false, error: error.message }
    }

    return { success: true, notification: data[0] }
  } catch (error) {
    console.error("Error in createNotification:", error)
    return { success: false, error: "Failed to create notification" }
  }
}

export async function getUserNotifications(userId: string, limit = 20, offset = 0) {
  try {
    const supabase = createServerSupabaseClient()

    return withNotificationsTable(async () => {
      const { data, error, count } = await supabase
        .from("notifications")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) {
        console.error("Error fetching notifications:", error)
        throw error
      }

      return {
        success: true,
        notifications: data || [],
        total: count || 0,
      }
    }, false)
  } catch (error) {
    console.error("Error in getUserNotifications:", error)
    // Check if error is related to missing table
    const errorMessage = error instanceof Error ? error.message : String(error)
    if (errorMessage.includes("relation") && errorMessage.includes("does not exist")) {
      return {
        success: false,
        notifications: [],
        total: 0,
        error: "Notifications table does not exist yet. Please run the database migration.",
        tableNotExists: true,
      }
    }
    return {
      success: false,
      notifications: [],
      total: 0,
      error: "Failed to fetch notifications",
    }
  }
}

export async function markNotificationAsRead(notificationId: number, userId: string) {
  try {
    const supabase = createServerSupabaseClient()

    // Verify the notification belongs to the user
    const { data: notification, error: fetchError } = await supabase
      .from("notifications")
      .select("user_id")
      .eq("id", notificationId)
      .single()

    if (fetchError) {
      console.error("Error fetching notification:", fetchError)
      return { success: false, error: "Notification not found" }
    }

    if (notification.user_id !== userId) {
      return { success: false, error: "Unauthorized" }
    }

    // Update the notification
    const { error } = await supabase
      .from("notifications")
      .update({
        read: true, // Changed from 'is_read' to 'read'
        updated_at: new Date().toISOString(),
      })
      .eq("id", notificationId)

    if (error) {
      console.error("Error marking notification as read:", error)
      return { success: false, error: "Failed to update notification" }
    }

    revalidatePath("/notifications")
    return { success: true }
  } catch (error) {
    console.error("Error in markNotificationAsRead:", error)
    return { success: false, error: "Failed to update notification" }
  }
}

export async function markAllNotificationsAsRead(userId: string) {
  try {
    const supabase = createServerSupabaseClient()

    const { error } = await supabase
      .from("notifications")
      .update({
        read: true, // Changed from 'is_read' to 'read'
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("read", false) // Changed from 'is_read' to 'read'

    if (error) {
      console.error("Error marking all notifications as read:", error)
      return { success: false, error: "Failed to update notifications" }
    }

    revalidatePath("/notifications")
    return { success: true }
  } catch (error) {
    console.error("Error in markAllNotificationsAsRead:", error)
    return { success: false, error: "Failed to update notifications" }
  }
}

export async function deleteNotification(notificationId: number, userId: string) {
  try {
    const supabase = createServerSupabaseClient()

    // Verify the notification belongs to the user
    const { data: notification, error: fetchError } = await supabase
      .from("notifications")
      .select("user_id")
      .eq("id", notificationId)
      .single()

    if (fetchError) {
      console.error("Error fetching notification:", fetchError)
      return { success: false, error: "Notification not found" }
    }

    if (notification.user_id !== userId) {
      return { success: false, error: "Unauthorized" }
    }

    // Delete the notification
    const { error } = await supabase.from("notifications").delete().eq("id", notificationId)

    if (error) {
      console.error("Error deleting notification:", error)
      return { success: false, error: "Failed to delete notification" }
    }

    revalidatePath("/notifications")
    return { success: true }
  } catch (error) {
    console.error("Error in deleteNotification:", error)
    return { success: false, error: "Failed to delete notification" }
  }
}

export async function getUnreadNotificationCount(userId: string) {
  try {
    const supabase = createServerSupabaseClient()

    return withNotificationsTable(async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false) // Changed from 'is_read' to 'read'

      if (error) {
        console.error("Error counting unread notifications:", error)
        throw error
      }

      return { success: true, count: count || 0 }
    }, false)
  } catch (error) {
    console.error("Error in getUnreadNotificationCount:", error)
    return { success: false, count: 0, error: "Failed to count notifications" }
  }
}
