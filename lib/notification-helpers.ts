import { createClientSupabaseClient } from "@/lib/supabase-client"
import { createServerSupabaseClient } from "@/lib/supabase-server"

/**
 * Checks if the notifications table exists
 * @param isClient Whether to use client or server Supabase client
 * @returns Object with exists boolean and error if any
 */
export async function checkNotificationsTableExists(isClient = false) {
  try {
    const supabase = isClient ? createClientSupabaseClient() : createServerSupabaseClient()

    const { error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).limit(1)

    if (error && error.message.includes("does not exist")) {
      return { exists: false, error: null }
    }

    if (error) {
      return { exists: false, error }
    }

    return { exists: true, error: null }
  } catch (error) {
    console.error("Error checking notifications table:", error)
    return {
      exists: false,
      error: error instanceof Error ? error : new Error("Unknown error checking notifications table"),
    }
  }
}

/**
 * Ensures the notifications table exists before performing an operation
 * @param callback Function to execute if table exists
 * @param isClient Whether to use client or server Supabase client
 * @returns Result of callback or error object
 */
export async function withNotificationsTable<T>(
  callback: () => Promise<T>,
  isClient = false,
): Promise<T | { success: false; error: string; tableNotExists?: boolean }> {
  const { exists, error } = await checkNotificationsTableExists(isClient)

  if (!exists) {
    console.warn("Notifications table does not exist yet")
    return {
      success: false,
      error: error ? error.message : "Notifications table does not exist yet. Please run the database migration.",
      tableNotExists: true,
    }
  }

  return callback()
}
