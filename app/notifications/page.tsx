import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import type { Database } from "@/lib/database.types"
import PersistentLayout from "@/components/persistent-layout"
import { redirect } from "next/navigation"
import { getUserNotifications } from "@/actions/notification-actions"
import { Bell, Check, Trash2, RefreshCw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function NotificationsPage() {
  let session = null
  let error = null
  let userName = null
  let userAvatar = null
  let userId = null
  let notifications = []

  try {
    const supabase = createServerComponentClient<Database>({ cookies })
    const { data, error: sessionError } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("Error getting session:", sessionError)
      error = sessionError.message
    } else {
      session = data.session

      if (session) {
        userId = session.user.id
        userName = session.user.user_metadata?.name || session.user.email?.split("@")[0]

        // Fetch user avatar
        const { data: userData } = await supabase.from("users").select("profile_picture").eq("id", userId).single()

        if (userData) {
          userAvatar = userData.profile_picture
        }

        // Fetch notifications
        const result = await getUserNotifications(userId, 50, 0)
        if (result.success) {
          notifications = result.notifications
        } else {
          error = result.error || "Failed to load notifications"
          // Check if it's specifically the table not existing error
          if (result.tableNotExists) {
            error =
              "The notifications system is not set up yet. Please run the database migration to create the notifications table."
          }
        }
      } else {
        // Redirect to home if not logged in
        redirect("/?signin=true")
      }
    }
  } catch (e) {
    console.error("Error in page component:", e)
    error = e instanceof Error ? e.message : "Unknown error"
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "new_follower":
        return <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">👤</div>
      case "plan_update":
        return (
          <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">📝</div>
        )
      case "event_request":
      case "event_accepted":
      case "event_declined":
        return (
          <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">🗓️</div>
        )
      case "new_message":
        return (
          <div className="h-8 w-8 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600">💬</div>
        )
      case "plan_comment":
        return (
          <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">💭</div>
        )
      case "plan_like":
        return <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">❤️</div>
      default:
        return <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">📣</div>
    }
  }

  const isActionableNotification = (type: string) => {
    return ["event_request", "plan_invite", "new_follower"].includes(type)
  }

  return (
    <PersistentLayout userId={userId} userName={userName} userAvatar={userAvatar}>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6" />
            Notifications
          </h1>

          <form action="/notifications">
            <Button variant="outline" size="sm" type="submit">
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </form>
        </div>

        {error && (
          <div className="bg-white rounded-lg shadow p-8 text-center mb-6">
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">{error}</div>

            {/notifications? table does not exist|relation.*notifications.*does not exist/i.test(error) && (
              <div className="mt-4">
                <p className="text-gray-600 mb-4">
                  The notifications table needs to be created in your database. This can be done by running the SQL
                  migration script.
                </p>
                <Link
                  href="/admin/setup?setup=notifications"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Setup Notifications Table
                </Link>
              </div>
            )}
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Bell className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No notifications</h3>
            <p className="text-gray-500">You don't have any notifications yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow divide-y divide-gray-100">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex items-start p-4 hover:bg-gray-50 transition-colors ${!notification.read ? "bg-blue-50" : ""}`}
              >
                <div className="flex-shrink-0 mr-4">{getNotificationIcon(notification.type)}</div>

                <div className="flex-1">
                  <div className="font-medium text-gray-900">{notification.title}</div>
                  <div className="text-gray-600">{notification.message}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                  </div>
                </div>

                <div className="flex-shrink-0 flex gap-1">
                  {isActionableNotification(notification.type) ? (
                    <>
                      <form action={`/api/notifications/${notification.id}/accept`} method="POST">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                          type="submit"
                        >
                          <Check className="h-4 w-4" />
                          <span className="sr-only">Accept</span>
                        </Button>
                      </form>
                      <form action={`/api/notifications/${notification.id}/decline`} method="POST">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                          type="submit"
                        >
                          <X className="h-4 w-4" />
                          <span className="sr-only">Decline</span>
                        </Button>
                      </form>
                    </>
                  ) : (
                    <form action={`/api/notifications/${notification.id}/delete`} method="POST">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-500 hover:text-red-600"
                        type="submit"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PersistentLayout>
  )
}
