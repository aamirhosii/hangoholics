"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { formatDistanceToNow } from "date-fns"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Bell, UserPlus, Calendar, MessageSquare, Trash2, RefreshCw, CheckCheck, Check, X } from "lucide-react"
import {
  getUserNotifications,
  markNotificationAsRead,
  deleteNotification,
  markAllNotificationsAsRead,
  type Notification,
} from "@/actions/notification-actions"
import { acceptEventRequest, rejectEventRequest } from "@/actions/event-actions"
import { toast } from "@/hooks/use-toast"
import { createClientSupabaseClient } from "@/lib/supabase-client"

interface NotificationsListProps {
  initialNotifications: Notification[]
  totalCount: number
}

export default function NotificationsList({ initialNotifications, totalCount }: NotificationsListProps) {
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(totalCount > initialNotifications.length)
  const router = useRouter()

  const limit = 20

  const loadMore = async () => {
    if (loadingMore || !hasMore) return

    setLoadingMore(true)
    try {
      const { notifications: newNotifications, count } = await getUserNotifications(
        notifications[0]?.user_id,
        limit,
        page * limit,
      )

      if (newNotifications && newNotifications.length > 0) {
        setNotifications((prev) => [...prev, ...newNotifications])
        setPage((prev) => prev + 1)
        setHasMore(count > (page + 1) * limit)
      } else {
        setHasMore(false)
      }
    } catch (error) {
      console.error("Error loading more notifications:", error)
    } finally {
      setLoadingMore(false)
    }
  }

  const refreshNotifications = async () => {
    setLoading(true)
    try {
      const { notifications: freshNotifications, count } = await getUserNotifications(
        notifications[0]?.user_id,
        limit,
        0,
      )

      if (freshNotifications) {
        setNotifications(freshNotifications)
        setPage(1)
        setHasMore(count > limit)
      }
    } catch (error) {
      console.error("Error refreshing notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const refreshNotifications = async () => {
      setLoading(true)
      try {
        const { notifications: freshNotifications, count } = await getUserNotifications(
          notifications[0]?.user_id,
          limit,
          0,
        )

        if (freshNotifications) {
          setNotifications(freshNotifications)
          setPage(1)
          setHasMore(count > limit)
        }
      } catch (error) {
        console.error("Error refreshing notifications:", error)
      } finally {
        setLoading(false)
      }
    }

    // Initial fetch is already done via props

    // Set up real-time subscription
    const supabase = createClientSupabaseClient()

    const channel = supabase
      .channel("notifications-list")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${notifications[0]?.user_id}`,
        },
        (payload) => {
          // Add new notification to the list
          const newNotification = payload.new as Notification
          setNotifications((prev) => [newNotification, ...prev])
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${notifications[0]?.user_id}`,
        },
        (payload) => {
          // Update existing notification
          const updatedNotification = payload.new as Notification
          setNotifications((prev) => prev.map((n) => (n.id === updatedNotification.id ? updatedNotification : n)))
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${notifications[0]?.user_id}`,
        },
        (payload) => {
          // Remove deleted notification
          const deletedId = payload.old.id
          setNotifications((prev) => prev.filter((n) => n.id !== deletedId))
        },
      )
      .subscribe()

    // Clean up subscription
    return () => {
      supabase.removeChannel(channel)
    }
  }, [notifications[0]?.user_id, limit])

  const handleMarkAllAsRead = async () => {
    if (!notifications.length || !notifications[0]?.user_id) return

    setLoading(true)
    try {
      await markAllNotificationsAsRead(notifications[0].user_id)
      setNotifications((prev) => prev.map((notification) => ({ ...notification, is_read: true })))
    } catch (error) {
      console.error("Error marking all notifications as read:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read
    if (!notification.is_read) {
      await markNotificationAsRead(notification.id)
      setNotifications((prev) => prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n)))
    }

    // Navigate based on notification type
    if (notification.related_user_id && notification.type === "new_follower") {
      router.push(`/profile/${notification.related_user_id}`)
    } else if (
      notification.related_plan_id &&
      ["plan_created", "plan_updated", "plan_cancelled"].includes(notification.type)
    ) {
      router.push(`/plan/${notification.related_plan_id}`)
    } else if (
      notification.related_event_id &&
      ["event_request", "event_accepted", "event_declined"].includes(notification.type)
    ) {
      router.push(`/my-events?event=${notification.related_event_id}`)
    } else if (notification.related_conversation_id && notification.type === "new_message") {
      router.push(`/inbox/${notification.related_conversation_id}`)
    }
  }

  const handleDeleteNotification = async (e: React.MouseEvent, notificationId: string) => {
    e.stopPropagation()

    try {
      await deleteNotification(notificationId)
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
    } catch (error) {
      console.error("Error deleting notification:", error)
    }
  }

  // New function to handle accepting event requests
  const handleAcceptRequest = async (e: React.MouseEvent, notification: Notification) => {
    e.stopPropagation()

    if (!notification.data?.requestId || !notification.user_id) return

    setActionLoading((prev) => ({ ...prev, [notification.id]: true }))

    try {
      const result = await acceptEventRequest(notification.data.requestId, notification.user_id)

      if (result.message) {
        toast({
          title: "Request accepted",
          description: result.message,
        })

        // Remove this notification from the list
        setNotifications((prev) => prev.filter((n) => n.id !== notification.id))
      }
    } catch (error) {
      console.error("Error accepting request:", error)
      toast({
        title: "Error",
        description: "Failed to accept request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setActionLoading((prev) => ({ ...prev, [notification.id]: false }))
    }
  }

  // New function to handle rejecting event requests
  const handleRejectRequest = async (e: React.MouseEvent, notification: Notification) => {
    e.stopPropagation()

    if (!notification.data?.requestId || !notification.user_id) return

    setActionLoading((prev) => ({ ...prev, [notification.id]: true }))

    try {
      const result = await rejectEventRequest(notification.data.requestId, notification.user_id)

      if (result.message) {
        toast({
          title: "Request rejected",
          description: result.message,
        })

        // Remove this notification from the list
        setNotifications((prev) => prev.filter((n) => n.id !== notification.id))
      }
    } catch (error) {
      console.error("Error rejecting request:", error)
      toast({
        title: "Error",
        description: "Failed to reject request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setActionLoading((prev) => ({ ...prev, [notification.id]: false }))
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "new_follower":
        return <UserPlus className="h-5 w-5 text-blue-400" />
      case "plan_created":
      case "plan_updated":
      case "plan_cancelled":
        return <Calendar className="h-5 w-5 text-purple-400" />
      case "event_request":
      case "event_accepted":
      case "event_declined":
        return <Calendar className="h-5 w-5 text-green-400" />
      case "new_message":
        return <MessageSquare className="h-5 w-5 text-pink-400" />
      default:
        return <Bell className="h-5 w-5 text-gray-400" />
    }
  }

  // Helper to determine if a notification has actionable requests
  const hasActionableRequest = (notification: Notification) => {
    return (
      notification.type === "event_request" ||
      notification.type === "plan_invite" ||
      (notification.type === "new_follower" && notification.data?.requestId) ||
      (notification.data?.requestId && ["event_request", "plan_invite"].includes(notification.type))
    )
  }

  if (notifications.length === 0) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-gray-700/50 flex items-center justify-center mb-4">
          <Bell className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-medium text-gray-200 mb-2">No notifications yet</h3>
        <p className="text-gray-400 mb-6">When you get notifications, they'll appear here</p>
        <Button
          variant="outline"
          onClick={refreshNotifications}
          disabled={loading}
          className="border-gray-700 text-gray-300 hover:bg-gray-700"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-200">
          {totalCount} {totalCount === 1 ? "Notification" : "Notifications"}
        </h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshNotifications}
            disabled={loading}
            className="border-gray-700 text-gray-300 hover:bg-gray-700"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllAsRead}
            disabled={loading || notifications.every((n) => n.is_read)}
            className="border-gray-700 text-gray-300 hover:bg-gray-700"
          >
            <CheckCheck className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {notifications.map((notification) => {
          const relatedUser = notification.users as any
          const isActionable = hasActionableRequest(notification)
          const isLoading = actionLoading[notification.id] || false

          return (
            <div
              key={notification.id}
              className={`p-4 rounded-lg flex items-start gap-3 transition-colors ${
                notification.is_read
                  ? "bg-gray-800/50 hover:bg-gray-800"
                  : "bg-gray-800/80 hover:bg-gray-800 border-l-4 border-purple-500"
              }`}
            >
              {relatedUser?.profile_picture ? (
                <Avatar className="h-10 w-10 border border-gray-700">
                  <AvatarImage
                    src={relatedUser.profile_picture || "/placeholder.svg"}
                    alt={relatedUser.name || "User"}
                  />
                  <AvatarFallback className="bg-gradient-to-br from-purple-900 to-pink-900 text-purple-300">
                    {relatedUser.name?.charAt(0).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center">
                  {getNotificationIcon(notification.type)}
                </div>
              )}

              <div className="flex-1">
                <div
                  className="text-gray-200 mb-1 cursor-pointer"
                  onClick={() => !isActionable && handleNotificationClick(notification)}
                >
                  {notification.content}
                </div>

                {isActionable && (
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={(e) => handleAcceptRequest(e, notification)}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4 mr-1" />
                      )}
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                      onClick={(e) => handleRejectRequest(e, notification)}
                      disabled={isLoading}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Decline
                    </Button>
                  </div>
                )}

                <div className="flex justify-between items-center mt-2">
                  <span className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                  </span>
                  <div className="flex-shrink-0 flex gap-1">
                    {isActionable ? (
                      <>
                        <Button
                          size="sm"
                          className="h-8 w-8 p-0 text-green-500 hover:text-green-600"
                          onClick={(e) => handleAcceptRequest(e, notification)}
                          disabled={isLoading}
                        >
                          <Check className="h-4 w-4" />
                          <span className="sr-only">Accept</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-gray-500 hover:text-red-600"
                          onClick={(e) => handleRejectRequest(e, notification)}
                          disabled={isLoading}
                        >
                          <X className="h-4 w-4" />
                          <span className="sr-only">Decline</span>
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-gray-400 hover:text-red-400 hover:bg-red-900/20"
                        onClick={(e) => handleDeleteNotification(e, notification.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {loadingMore && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-gray-800/50 rounded-lg p-4 flex gap-3">
                <Skeleton className="h-10 w-10 rounded-full bg-gray-700" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4 bg-gray-700" />
                  <Skeleton className="h-4 w-full bg-gray-700" />
                  <div className="flex justify-between items-center mt-2">
                    <Skeleton className="h-4 w-24 bg-gray-700" />
                    <Skeleton className="h-8 w-8 rounded-full bg-gray-700" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="mt-6 text-center">
            <Button
              variant="outline"
              onClick={loadMore}
              disabled={loadingMore}
              className="border-gray-700 text-gray-300 hover:bg-gray-700"
            >
              {loadingMore ? "Loading..." : "Load More"}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
