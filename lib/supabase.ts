import { createClient } from "@supabase/supabase-js"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import type { Database } from "@/lib/database.types"

// Re-export createClient from @supabase/supabase-js
export { createClient }

// Create a client with the supabase URL and key
export const createStandaloneSupabaseClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase credentials. Please check your .env.local file.")
  }

  return createClient(supabaseUrl, supabaseKey)
}

// Singleton instance
let clientInstance: ReturnType<typeof createClientComponentClient<Database>> | null = null

// For client components - uses a true singleton pattern
export const createClientSupabaseClient = () => {
  if (typeof window === "undefined") {
    // Server-side rendering - create a new instance each time
    try {
      return createClientComponentClient<Database>()
    } catch (error) {
      console.error("Error creating client Supabase client during SSR:", error)
      // Return a dummy client that will be replaced on the client side
      return createClientComponentClient<Database>()
    }
  }

  // Client-side - use singleton
  if (!clientInstance) {
    try {
      clientInstance = createClientComponentClient<Database>()
    } catch (error) {
      console.error("Error creating client Supabase client:", error)
      throw error
    }
  }

  return clientInstance
}

// Handle auth error and refresh token issues
export const handleAuthError = async (error: any) => {
  if (typeof window !== "undefined") {
    const supabase = createClientSupabaseClient()

    // If we get a refresh token error, sign out to clear the invalid state
    if (
      error?.message?.includes("refresh_token_not_found") ||
      error?.code === "refresh_token_not_found" ||
      error?.name === "AuthApiError"
    ) {
      try {
        await supabase.auth.signOut()
        console.log("Signed out due to auth error:", error)

        // Use relative URL instead of absolute URL with NEXT_PUBLIC_SITE_URL
        window.location.href = "/?auth_error=true"
      } catch (signOutError) {
        console.error("Error signing out:", signOutError)
      }
    }
  }
}

// Export a pre-created client for direct import in client components
// We'll initialize this lazily to avoid SSR issues
export const getSupabaseClient = () => {
  if (typeof window === "undefined") {
    // During SSR, return null or a dummy client
    return null
  }

  // On the client, create and return the client
  return createClientSupabaseClient()
}

// For backward compatibility
export const supabaseClient = typeof window !== "undefined" ? getSupabaseClient() : null

// Define server functions directly here to avoid import issues
// These are dummy implementations that will throw errors if used in client components
export const createServerSupabaseClient = () => {
  if (typeof window !== "undefined") {
    throw new Error("createServerSupabaseClient can only be used in server components")
  }

  // This is a placeholder - in server components, this should be imported from @/lib/supabase-server
  throw new Error("This function should be imported from @/lib/supabase-server in server components")
}

export const createServerComponentSupabaseClient = async () => {
  if (typeof window !== "undefined") {
    throw new Error("createServerComponentSupabaseClient can only be used in server components")
  }

  // This is a placeholder - in server components, this should be imported from @/lib/supabase-server
  throw new Error("This function should be imported from @/lib/supabase-server in server components")
}
