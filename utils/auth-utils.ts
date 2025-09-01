import { createClientSupabaseClient } from "@/lib/supabase-client"

/**
 * Comprehensive sign out function that ensures the user session is completely terminated
 * and redirects to the home page
 */
export async function signOutAndRedirect() {
  try {
    const supabase = createClientSupabaseClient()

    // Sign out from Supabase
    await supabase.auth.signOut()

    // Clear any auth-related items from storage
    if (typeof window !== "undefined") {
      // Clear Supabase items from localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && (key.startsWith("sb-") || key.includes("supabase"))) {
          localStorage.removeItem(key)
        }
      }

      // Clear Supabase items from sessionStorage
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i)
        if (key && (key.startsWith("sb-") || key.includes("supabase"))) {
          sessionStorage.removeItem(key)
        }
      }

      // Clear cookies (this is a basic approach, may not clear all cookies)
      document.cookie.split(";").forEach((c) => {
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/")
      })
    }

    // Small delay to ensure everything is cleared before redirect
    setTimeout(() => {
      // Force a complete page reload and redirect to home
      window.location.href = "/"
    }, 100)
  } catch (error) {
    console.error("Error during sign out process:", error)
    // Even if there's an error, try to redirect
    window.location.href = "/"
  }
}
