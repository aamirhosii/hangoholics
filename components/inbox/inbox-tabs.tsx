"use client"

import { useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import SimpleInbox from "./simple-inbox"
import { MessageSquare, Loader2, RefreshCw } from "lucide-react"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function InboxTabs() {
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [unreadCount, setUnreadCount] = useState(0)
  const supabase = createClientSupabaseClient()

  // Function to count unread messages
  const countUnreadMessages = async (uid: string) => {
    try {
      // Get all conversations where the user is a participant
      const { data: participations, error: participationsError } = await supabase
        .from("conversation_participants")
        .select("conversation_id, last_read_at")
        .eq("user_id", uid)

      if (participationsError) {
        console.error("Error fetching participations:", participationsError)
        return 0
      }

      if (!participations || participations.length === 0) {
        return 0
      }

      // Create a map of conversation ID to last read time
      const lastReadMap = participations.reduce((acc, p) => {
        acc[p.conversation_id] = p.last_read_at || "1970-01-01T00:00:00Z"
        return acc
      }, {})

      // Get all conversation IDs
      const conversationIds = participations.map((p) => p.conversation_id)

      // Count unread messages
      let totalUnread = 0

      for (const convId of conversationIds) {
        const { count, error } = await supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .eq("conversation_id", convId)
          .neq("sender_id", uid)
          .gt("created_at", lastReadMap[convId])

        if (!error && count !== null) {
          totalUnread += count
        }
      }

      return totalUnread
    } catch (error) {
      console.error("Error counting unread messages:", error)
      return 0
    }
  }

  useEffect(() => {
    const fetchUserId = async () => {
      try {
        const supabase = createClientSupabaseClient()
        const { data: session } = await supabase.auth.getSession()

        if (session?.session?.user) {
          const uid = session.session.user.id
          setUserId(uid)

          // Fetch counts
          const unread = await countUnreadMessages(uid)
          setUnreadCount(unread)
        }
      } catch (error) {
        console.error("Error fetching user session:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchUserId()

    // Set up real-time subscription for new messages
    const messageChannel = supabase
      .channel("public:messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        () => {
          if (userId) {
            countUnreadMessages(userId).then(setUnreadCount)
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(messageChannel)
    }
  }, [userId])

  const handleRefresh = () => {
    if (userId) {
      countUnreadMessages(userId).then(setUnreadCount)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center p-10">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
          <p className="text-gray-500 dark:text-gray-400">Loading inbox...</p>
        </div>
      </div>
    )
  }

  if (!userId) {
    return <div className="p-4">Please sign in to view your inbox.</div>
  }

  return (
    <div className="flex flex-col h-full">
      <h1 className="text-2xl font-semibold text-purple-700 mb-4 px-1">Inbox</h1>

      <div className="bg-white dark:bg-gray-950 rounded-lg shadow-sm overflow-hidden flex-1 flex flex-col">
        <Tabs defaultValue="messages" className="w-full flex-1 flex flex-col">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 px-4 py-2">
            <TabsList className="bg-transparent p-0 h-auto">
              <TabsTrigger
                value="messages"
                className="rounded-md px-4 py-2 text-sm font-medium data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700 data-[state=active]:shadow-none"
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  <span>Messages</span>
                  {unreadCount > 0 && (
                    <Badge className="bg-purple-600 text-white rounded-full h-5 min-w-5 flex items-center justify-center">
                      {unreadCount}
                    </Badge>
                  )}
                </div>
              </TabsTrigger>
            </TabsList>

            <Button variant="ghost" size="sm" onClick={handleRefresh} className="text-gray-500 hover:text-purple-700">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>

          <div className="p-4 border-b border-gray-100 dark:border-gray-800">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-200 dark:border-gray-700 rounded-md text-sm"
              />
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            <TabsContent value="messages" className="p-0 m-0 h-full">
              {userId ? (
                <SimpleInbox
                  userId={userId}
                  filterType="conversations"
                  searchTerm={searchTerm}
                  onCountUpdate={() => setUnreadCount(0)}
                />
              ) : (
                <div className="p-6 bg-white dark:bg-gray-950 text-center">
                  <p className="text-gray-500 dark:text-gray-400">Please sign in to view your messages.</p>
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  )
}
