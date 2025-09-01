"use client"

import { useEffect, useState, type ReactNode } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"

interface ClientAuthCheckProps {
  children: ReactNode
  fallback: ReactNode
}

export default function ClientAuthCheck({ children, fallback }: ClientAuthCheckProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClientSupabaseClient()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // First try to get the session (this is more reliable)
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("Session error:", sessionError)
          setIsAuthenticated(false)
          setIsLoading(false)
          return
        }

        if (sessionData.session) {
          setIsAuthenticated(true)
        } else {
          // Fallback to getUser if session is not available
          try {
            const { data: userData, error } = await supabase.auth.getUser()

            if (error) {
              console.log("User not authenticated:", error.message)
              setIsAuthenticated(false)
            } else if (userData.user) {
              setIsAuthenticated(true)
            } else {
              setIsAuthenticated(false)
            }
          } catch (userError) {
            console.error("Error getting user:", userError)
            setIsAuthenticated(false)
          }
        }
      } catch (error) {
        console.error("Error in checkAuth:", error)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()

    // Set up auth state change listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        setIsAuthenticated(true)
      } else if (event === "SIGNED_OUT" || event === "USER_DELETED") {
        setIsAuthenticated(false)
      } else if (event === "TOKEN_REFRESHED") {
        // Successfully refreshed token
        setIsAuthenticated(true)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase])

  if (isLoading) {
    return (
      <div className="flex justify-center p-4">
        <div className="animate-spin h-6 w-6 border-4 border-pink-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return isAuthenticated ? children : fallback
}
