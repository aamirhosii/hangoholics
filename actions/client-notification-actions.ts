"use client"

import { createClientSupabaseClient } from "@/lib/supabase-client"
import { withNotificationsTable } from "@/lib/notification-helpers"

export async function getClientUnreadNotificationCount() {
  try {
    const supabase = createClientSupabaseClient()

    // Check if user is authenticated
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      return { success: false, count: 0, error: "Not authenticated" }
    }

    const userId = session.user.id

    return withNotificationsTable(async () => {
      // Count unread notifications
      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false)

      if (error) {
        console.error("Error fetching notification count:", error)
        return { success: false, count: 0, error: error.message }
      }

      return { success: true, count: count || 0 }
    }, true)
  } catch (error) {
    console.error("Error in getClientUnreadNotificationCount:", error)
    return { success: false, count: 0, error: String(error) }
  }
}

export async function getClientNotifications(limit = 20, offset = 0) {
  try {
    const supabase = createClientSupabaseClient()

    // Get current user
    const { data: sessionData } = await supabase.auth.getSession()
    if (!sessionData.session) {
      return { success: false, notifications: [], total: 0, error: "Not authenticated" }
    }

    const userId = sessionData.session.user.id

    return withNotificationsTable(async () => {
      const { data, error, count } = await supabase
        .from("notifications")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) {
        console.error("Error fetching notifications:", error)
        return { success: false, notifications: [], total: 0, error: error.message }
      }

      return {
        success: true,
        notifications: data || [],
        total: count || 0,
      }
    }, true)
  } catch (error) {
    console.error("Error in getClientNotifications:", error)
    return {
      success: false,
      notifications: [],
      total: 0,
      error: String(error),
    }
  }
}

export async function markClientNotificationAsRead(notificationId: string) {
  try {
    const supabase = createClientSupabaseClient()

    return withNotificationsTable(async () => {
      const { error } = await supabase.from("notifications").update({ read: true }).eq("id", notificationId)

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true }
    }, true)
  } catch (error) {
    return { success: false, error: String(error) }
  }
}

export async function markAllClientNotificationsAsRead() {
  try {
    const supabase = createClientSupabaseClient()

    // Check if user is authenticated
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      return { success: false, error: "Not authenticated" }
    }

    const userId = session.user.id

    return withNotificationsTable(async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", userId)
        .eq("read", false)

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true }
    }, true)
  } catch (error) {
    return { success: false, error: String(error) }
  }
}
