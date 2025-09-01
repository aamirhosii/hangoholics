"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Sparkles } from "lucide-react"
import MyPlansList from "@/components/my-plans-list"
import { supabaseClient } from "@/lib/supabase"
import PersistentLayout from "@/components/persistent-layout"

export default function MyPlansPage() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const supabase = supabaseClient!

  useEffect(() => {
    const checkAuth = async () => {
      try {
        setLoading(true)

        // First try to get the session
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("Error getting session:", sessionError)
          setError(sessionError.message)
          setSession(null)
        } else if (sessionData.session) {
          console.log("Session found:", sessionData.session.user.id)
          setSession(sessionData.session)
          setError(null)
        } else {
          // Fallback to getUser
          const { data: userData, error: userError } = await supabase.auth.getUser()

          if (userError) {
            console.error("Error getting user:", userError)
            setError(userError.message)
            setSession(null)
          } else if (userData.user) {
            console.log("User found:", userData.user.id)
            // Create a session-like object
            setSession({
              user: userData.user,
            })
            setError(null)
          } else {
            console.log("No authenticated user found")
            setSession(null)
          }
        }
      } catch (e) {
        console.error("Error in client auth check:", e)
        setError(e instanceof Error ? e.message : "Unknown error")
        setSession(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [supabase])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-purple-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  // If not logged in, redirect to home
  if (!session) {
    router.push("/")
    return null
  }

  const myPlansContent = (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <div className="flex justify-center mb-3">
          <Sparkles className="h-10 w-10 text-purple-500" />
        </div>
        <h1 className="text-3xl font-bold mb-2 text-purple-600">My Plans</h1>
        <p className="text-gray-600">Manage your dropped plans</p>
      </div>

      {error && (
        <div className="w-full mb-6 p-4 bg-red-50 text-red-600 rounded-xl border-2 border-red-200">
          <p className="font-medium">Error connecting to Supabase:</p>
          <p className="text-sm">{error}</p>
          <p className="text-sm mt-2">Please check your environment variables and Supabase configuration.</p>
        </div>
      )}

      <div className="w-full">
        <MyPlansList userId={session?.user?.id} />
      </div>
    </div>
  )

  return (
    <PersistentLayout
      userId={session.user.id}
      userName={session?.user?.user_metadata?.name || session?.user?.email?.split("@")[0]}
      userAvatar={session?.user?.user_metadata?.avatar_url}
    >
      {myPlansContent}
    </PersistentLayout>
  )
}
