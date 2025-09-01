"use client"

import { useEffect, useState } from "react"
import { Bell } from "lucide-react"
import { getClientUnreadNotificationCount } from "@/actions/client-notification-actions"
import Link from "next/link"
import { createClientSupabaseClient } from "@/lib/supabase"

export function NotificationBadge() {
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchNotificationCount = async () => {
      try {
        setLoading(true)
        const result = await getClientUnreadNotificationCount()
        if (result.success) {
          setCount(result.count)
        }
      } catch (error) {
        console.error("Error fetching notification count:", error)
      } finally {
        setLoading(false)
      }
    }

    // Initial fetch
    fetchNotificationCount()

    // Set up real-time subscription
    const supabase = createClientSupabaseClient()

    const channel = supabase
      .channel("notification-count")
      .on(
        "postgres_changes",
        {
          event: "*", // Listen for all events (INSERT, UPDATE, DELETE)
          schema: "public",
          table: "notifications",
        },
        () => {
          // Refetch count when any notification changes
          fetchNotificationCount()
        },
      )
      .subscribe()

    // Clean up subscription
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <Link href="/notifications" className="relative inline-flex items-center">
      <Bell className="h-5 w-5" />
      {count > 0 && !loading && (
        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  )
}
