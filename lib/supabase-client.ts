"use client"

import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import type { Database } from "./database.types"

// Create a singleton instance to avoid multiple instances
let supabaseClient: ReturnType<typeof createClientComponentClient<Database>> | null = null

export const getSupabaseClient = () => {
  if (typeof window === "undefined") {
    return null // Return null during SSR
  }

  if (!supabaseClient) {
    try {
      supabaseClient = createClientComponentClient<Database>()
    } catch (error) {
      console.error("Error creating Supabase client:", error)
      // Return null instead of throwing to prevent client-side crashes
      return null
    }
  }
  return supabaseClient
}

// Add the missing createClientSupabaseClient function with error handling
export const createClientSupabaseClient = () => {
  if (typeof window === "undefined") {
    // During SSR, return a dummy client that won't be used
    return {} as ReturnType<typeof createClientComponentClient<Database>>
  }

  try {
    return getSupabaseClient() || createClientComponentClient<Database>()
  } catch (error) {
    console.error("Error in createClientSupabaseClient:", error)
    // Return a dummy client that won't crash the app
    return {} as ReturnType<typeof createClientComponentClient<Database>>
  }
}
