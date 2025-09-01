"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Loader2 } from "lucide-react"

export function AdminAuthCheck({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const supabase = createClientSupabaseClient()

  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        setIsLoading(true)

        // Check if user is logged in
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session) {
          console.log("No active session, redirecting to admin login")
          router.push("/admin/login")
          return
        }

        // Check if user is an admin
        const { data: userData, error } = await supabase
          .from("users")
          .select("is_admin")
          .eq("id", session.user.id)
          .single()

        if (error) {
          console.error("Error fetching admin status:", error)
          router.push("/admin/login?error=fetch")
          return
        }

        if (!userData || !userData.is_admin) {
          console.warn("User is not authorized as admin")
          // Sign the user out
          await supabase.auth.signOut()
          router.push("/admin/login?error=unauthorized")
          return
        }

        // User is authorized
        setIsAuthorized(true)
      } catch (error) {
        console.error("Admin auth check error:", error)
        router.push("/admin/login?error=unknown")
      } finally {
        setIsLoading(false)
      }
    }

    checkAdminStatus()

    // Set up auth state change listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setIsAuthorized(false)
        router.push("/admin/login")
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [router, supabase])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm text-gray-500">Verifying admin credentials...</p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return null
  }

  return <>{children}</>
}
