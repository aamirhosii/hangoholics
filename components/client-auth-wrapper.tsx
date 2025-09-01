"use client"

import { useState, useEffect, type ReactNode } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import Link from "next/link"

interface ClientAuthWrapperProps {
  children: ReactNode
  fallback?: ReactNode
}

export default function ClientAuthWrapper({ children, fallback }: ClientAuthWrapperProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const supabase = createClientSupabaseClient()

  useEffect(() => {
    let isMounted = true

    const checkAuth = async () => {
      if (!isMounted) return

      try {
        // Try to get session from localStorage first for immediate response
        let localAuth = false
        try {
          // Safely check localStorage
          if (typeof window !== "undefined") {
            const storedSession = localStorage.getItem("supabase.auth.token")
            if (storedSession) {
              localAuth = true
              if (isMounted) {
                setIsAuthenticated(true)
              }
            }
          }
        } catch (e) {
          // Ignore localStorage errors
          console.log("LocalStorage error (non-critical):", e)
        }

        // Then verify with actual API call
        const supabase = createClientSupabaseClient()

        // Guard against invalid supabase client
        if (!supabase || !supabase.auth) {
          console.error("Invalid Supabase client")
          if (isMounted) {
            setIsAuthenticated(false)
            setIsLoading(false)
          }
          return
        }

        const { data, error } = await supabase.auth.getSession()

        if (!isMounted) return

        if (error) {
          console.error("Auth error:", error)
          setAuthError(error.message)
          setIsAuthenticated(false)

          // If we get a refresh token error, try to sign out to clear the invalid state
          if (error.message.includes("refresh_token_not_found")) {
            try {
              await supabase.auth.signOut()
              console.log("Signed out due to invalid refresh token")
            } catch (signOutError) {
              console.error("Error signing out:", signOutError)
            }
          }
        } else if (data.session) {
          setIsAuthenticated(true)
          setAuthError(null)
        } else {
          setIsAuthenticated(false)
        }
      } catch (error) {
        console.error("Error in client auth check:", error)
        if (isMounted) {
          setIsAuthenticated(false)
          setAuthError(error instanceof Error ? error.message : "Unknown authentication error")
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    checkAuth()

    // Set up auth state change listener with error handling
    let subscription = { unsubscribe: () => {} }

    try {
      const supabase = createClientSupabaseClient()
      if (supabase && supabase.auth) {
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          if (!isMounted) return

          if (event === "SIGNED_IN" && session) {
            setIsAuthenticated(true)
            setAuthError(null)
            setIsLoading(false)
          } else if (event === "SIGNED_OUT") {
            setIsAuthenticated(false)
            setIsLoading(false)
          } else if (event === "TOKEN_REFRESHED") {
            setIsAuthenticated(true)
            setAuthError(null)
          } else if (event === "USER_UPDATED") {
            setIsAuthenticated(true)
            setAuthError(null)
          }
        })

        subscription = data.subscription
      }
    } catch (error) {
      console.error("Error setting up auth state change listener:", error)
    }

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-10 bg-white rounded-lg border border-pink-100 shadow-sm">
        <div className="animate-spin h-8 w-8 border-4 border-pink-300 border-t-transparent rounded-full mb-4"></div>
        <p className="text-gray-500">Loading your inbox...</p>
      </div>
    )
  }

  if (authError) {
    return (
      <div className="p-6 bg-white rounded-lg border border-pink-100 shadow-sm text-center">
        <p className="text-red-500 mb-4">Authentication error: {authError}</p>
        <p className="text-gray-500 mb-4">Please sign in again to continue.</p>
        <Link href="/?signin=true">
          <Button className="bg-pink-500 hover:bg-pink-600 text-white">Sign In</Button>
        </Link>
      </div>
    )
  }

  if (!isAuthenticated) {
    if (fallback) {
      return <>{fallback}</>
    }

    return (
      <div className="p-6 bg-white rounded-lg border border-pink-100 shadow-sm text-center">
        <p className="text-gray-500 mb-4">Please sign in to view your inbox.</p>
        <Link href="/?signin=true">
          <Button className="bg-pink-500 hover:bg-pink-600 text-white">Sign In</Button>
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
