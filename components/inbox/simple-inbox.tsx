"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { formatDistanceToNow, parseISO } from "date-fns"
import Link from "next/link"
import { MessageSquare, Search, RefreshCw, AlertCircle } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createClientSupabaseClient } from "@/lib/supabase"
import { useRouter } from "next/navigation"

interface SimpleInboxProps {
  userId: string
  filterType?: "conversations" | "requests" | "all"
  onCountUpdate?: () => void
  searchTerm?: string
}

export default function SimpleInbox({ userId, filterType = "all", onCountUpdate, searchTerm = "" }: SimpleInboxProps) {
  const [conversations, setConversations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const router = useRouter()
  const conversationsRef = useRef<any[]>([])
  const supabase = createClientSupabaseClient()

  const fetchConversations = useCallback(
    async (showLoading = true) => {
      if (!userId) {
        console.error("No user ID provided to SimpleInbox component")
        setError("User ID is missing. Please try signing in again.")
        setLoading(false)
        return
      }

      try {
        if (showLoading) {
          setIsRefreshing(true)
        }

        // Show a better loading state with skeleton UI
        setLoading(true)

        console.log("Fetching conversations for user:", userId)

        // Get all conversation IDs where the user is a participant
        const { data: participations, error: participationsError } = await supabase
          .from("conversation_participants")
          .select("conversation_id, last_read_at")
          .eq("user_id", userId)

        if (participationsError) {
          console.error("Error fetching participations:", participationsError)
          setError(`Failed to fetch conversations: ${participationsError.message}`)
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        console.log("Found participations:", participations?.length || 0)

        if (!participations || participations.length === 0) {
          setConversations([])
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        // Create a map of conversation ID to last read time
        const lastReadMap = participations.reduce((acc, p) => {
          acc[p.conversation_id] = p.last_read_at || "1970-01-01T00:00:00Z"
          return acc
        }, {})

        // Get all conversation details
        const conversationIds = participations.map((p) => p.conversation_id)
        const { data: conversationData, error: conversationsError } = await supabase
          .from("conversations")
          .select("*")
          .in("id", conversationIds)
          .order("updated_at", { ascending: false })

        if (conversationsError) {
          console.error("Error fetching conversations:", conversationsError)
          setError(`Failed to fetch conversation details: ${conversationsError.message}`)
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        console.log("Found conversations:", conversationData?.length || 0)

        if (!conversationData || conversationData.length === 0) {
          setConversations([])
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        // Filter conversations based on type
        let filteredConversations = conversationData
        if (filterType === "requests") {
          filteredConversations = conversationData.filter(
            (c) => c.title?.startsWith("Join Request:") || c.title?.startsWith("Request to join"),
          )
        } else if (filterType === "conversations") {
          filteredConversations = conversationData.filter(
            (c) => !c.title?.startsWith("Join Request:") && !c.title?.startsWith("Request to join"),
          )
        }

        if (filteredConversations.length === 0) {
          setConversations([])
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        // Get all messages for these conversations in a single query
        const filteredIds = filteredConversations.map((c) => c.id)
        const { data: allMessages, error: messagesError } = await supabase
          .from("messages")
          .select("*")
          .in("conversation_id", filteredIds)
          .order("created_at", { ascending: false })

        if (messagesError) {
          console.error("Error fetching messages:", messagesError)
          setError(`Failed to fetch messages: ${messagesError.message}`)
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        console.log("Found messages:", allMessages?.length || 0)

        // Group messages by conversation
        const messagesByConversation = allMessages
          ? allMessages.reduce((acc, msg) => {
              if (!acc[msg.conversation_id]) {
                acc[msg.conversation_id] = []
              }
              acc[msg.conversation_id].push(msg)
              return acc
            }, {})
          : {}

        // Get all participants in a single query
        const { data: allParticipants, error: participantsError } = await supabase
          .from("conversation_participants")
          .select("conversation_id, user_id")
          .in("conversation_id", filteredIds)
          .neq("user_id", userId)

        if (participantsError) {
          console.error("Error fetching participants:", participantsError)
          setError(`Failed to fetch participants: ${participantsError.message}`)
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        console.log("Found participants:", allParticipants?.length || 0)

        // Group participants by conversation
        const participantsByConversation = allParticipants
          ? allParticipants.reduce((acc, p) => {
              if (!acc[p.conversation_id]) {
                acc[p.conversation_id] = []
              }
              acc[p.conversation_id].push(p.user_id)
              return acc
            }, {})
          : {}

        // Get all user details in a single query
        const allUserIds = allParticipants ? [...new Set(allParticipants.map((p) => p.user_id))] : []
        const { data: allUsers, error: usersError } = await supabase
          .from("users")
          .select("id, name, username, email, profile_picture")
          .in("id", allUserIds)

        if (usersError) {
          console.error("Error fetching user details:", usersError)
          setError(`Failed to fetch user details: ${usersError.message}`)
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        console.log("Found users:", allUsers?.length || 0)

        // Create a map of user ID to user details
        const userMap = allUsers
          ? allUsers.reduce((acc, user) => {
              acc[user.id] = user
              return acc
            }, {})
          : {}

        // Get all sender IDs from messages
        const allSenderIds = allMessages ? [...new Set(allMessages.map((msg) => msg.sender_id))] : []

        // Get all sender details in a single query
        const { data: allSenders, error: sendersError } = await supabase
          .from("users")
          .select("id, name, username, email, profile_picture")
          .in("id", allSenderIds)

        if (sendersError) {
          console.error("Error fetching sender details:", sendersError)
          setError(`Failed to fetch sender details: ${sendersError.message}`)
          setLoading(false)
          setIsRefreshing(false)
          return
        }

        // Create a map of sender ID to sender details
        const senderMap = allSenders
          ? allSenders.reduce((acc, user) => {
              acc[user.id] = user
              return acc
            }, {})
          : {}

        // Process each conversation
        const processedConversations = filteredConversations.map((conv) => {
          // Get the last message for this conversation
          const conversationMessages = messagesByConversation[conv.id] || []
          const lastMessage = conversationMessages.length > 0 ? conversationMessages[0] : null

          // Get participant IDs for this conversation
          const participantIds = participantsByConversation[conv.id] || []

          // Get participant details
          const participants = participantIds.map((id) => userMap[id] || { id })

          // Count unread messages
          const unreadCount = conversationMessages.filter(
            (msg) => msg.sender_id !== userId && new Date(msg.created_at) > new Date(lastReadMap[conv.id]),
          ).length

          // Add sender details to the last message
          let enrichedLastMessage = null
          if (lastMessage) {
            const sender = senderMap[lastMessage.sender_id] || { id: lastMessage.sender_id }
            enrichedLastMessage = {
              ...lastMessage,
              sender,
            }
          }

          // Extract plan title from conversation title if it's a join request
          let planTitle = null
          if (conv.title?.startsWith("Join Request:")) {
            planTitle = conv.title.replace("Join Request:", "").trim()
          }

          return {
            id: conv.id,
            title: conv.title || "Conversation",
            last_message: enrichedLastMessage,
            participants,
            unread_count: unreadCount,
            is_request: conv.title?.startsWith("Join Request:") || conv.title?.startsWith("Request to join"),
            plan_title: planTitle,
            created_at: conv.created_at,
            updated_at: conv.updated_at,
          }
        })

        console.log("Processed conversations:", processedConversations.length)

        conversationsRef.current = processedConversations
        setConversations(processedConversations)
        setError(null)

        // Call the onCountUpdate callback if provided
        if (onCountUpdate) {
          onCountUpdate()
        }
      } catch (err) {
        console.error("Error in fetchConversations:", err)
        setError(err instanceof Error ? err.message : "Failed to load conversations")
      } finally {
        setLoading(false)
        setIsRefreshing(false)
      }
    },
    [supabase, userId, filterType],
  )

  useEffect(() => {
    if (userId) {
      console.log("Initial fetch for user:", userId)
      fetchConversations()
    }

    // Set up real-time subscription for new messages
    const channel = supabase
      .channel("public:messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          console.log("Real-time message received:", payload)

          // Check if the new message belongs to one of our conversations
          const conversationId = payload.new.conversation_id
          const existingConversation = conversationsRef.current.find((conv) => conv.id === conversationId)

          if (existingConversation) {
            console.log("Message belongs to existing conversation, refreshing...")
            // Fetch the updated conversation data
            fetchConversations(false)
          }
        },
      )
      .subscribe()

    console.log("Subscribed to real-time messages")

    return () => {
      console.log("Cleaning up subscription")
      supabase.removeChannel(channel)
    }
  }, [userId, fetchConversations, supabase])

  // Filter conversations based on search term
  const filteredConversations = conversations.filter((conversation) => {
    if (!searchTerm) return true

    const title = conversation.title?.toLowerCase() || ""
    const lastMessage = conversation.last_message?.content?.toLowerCase() || ""
    const participantNames = conversation.participants
      .map((p) => p.name || p.username || "")
      .join(" ")
      .toLowerCase()

    const searchLower = searchTerm.toLowerCase()

    return title.includes(searchLower) || lastMessage.includes(searchLower) || participantNames.includes(searchLower)
  })

  // Function to get a profile image URL for a user
  const getProfileImageUrl = (participant: any) => {
    // If the user has a profile picture, use it
    if (participant.profile_picture) {
      return participant.profile_picture
    }

    // Otherwise, use our default profile picture
    return "/images/default-profile.png"
  }

  // Function to get avatar fallback text
  const getAvatarFallback = (participant: any) => {
    const name = participant.name || participant.username || participant.email?.split("@")[0] || "User"
    return name.charAt(0).toUpperCase() + (name.split(" ")[1]?.charAt(0)?.toUpperCase() || "")
  }

  if (loading) {
    return (
      <div className="flex flex-col space-y-4 p-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center space-x-4 p-3 rounded-lg animate-pulse">
            <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-gray-700"></div>
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
        <p className="text-red-500 dark:text-red-400">{error}</p>
        <button
          onClick={fetchConversations}
          className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-md text-sm hover:bg-purple-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
          <MessageSquare className="h-8 w-8 text-purple-500" />
        </div>
        <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-2">No messages yet</h3>
        <p className="text-gray-500 dark:text-gray-400 mb-4">
          {filterType === "requests"
            ? "When people request to join your plans, they will appear here."
            : "When you connect with others, your conversations will appear here."}
        </p>
      </div>
    )
  }

  if (filteredConversations.length === 0 && searchTerm) {
    return (
      <div className="p-6 text-center text-gray-500 dark:text-gray-400">
        <p>No conversations match your search.</p>
      </div>
    )
  }

  return (
    <div>
      {/* Search bar */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => {
              /* Handle search */
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* Conversations list */}
      <div className="max-h-[calc(100vh-20rem)] overflow-y-auto">
        {filteredConversations.map((conversation) => {
          // Get the other participant's details
          const otherParticipant = conversation.participants[0] || {}

          // Determine display name
          let displayName = conversation.title || "Conversation"

          // If it's not a request, use the other participant's name
          if (!conversation.is_request && otherParticipant) {
            displayName =
              otherParticipant.name || otherParticipant.username || otherParticipant.email?.split("@")[0] || "User"
          }

          // If the title starts with "Join Request:" or "Request to join", extract the plan name
          if (displayName.startsWith("Join Request:")) {
            const planName = displayName.replace("Join Request:", "").trim()
            displayName = `Request for ${planName}`
          } else if (displayName.startsWith("Request to join")) {
            displayName = "Event Request"
          }

          // Get the last message details
          const lastMessage = conversation.last_message
          const lastMessageTime = lastMessage
            ? formatDistanceToNow(parseISO(lastMessage.created_at), { addSuffix: true })
            : "No messages"

          // Get avatar info
          const avatarSrc = getProfileImageUrl(otherParticipant)
          const avatarFallback = getAvatarFallback(otherParticipant)

          return (
            <Link
              key={conversation.id}
              href={`/inbox/${conversation.id}`}
              className="block hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
            >
              <div className="p-4 flex items-start gap-3 border-b border-gray-100 dark:border-gray-800">
                <Avatar className="h-12 w-12 border-2 border-white dark:border-gray-800 shadow-sm">
                  <AvatarImage src={avatarSrc || "/placeholder.svg"} alt={displayName} />
                  <AvatarFallback className="bg-purple-100 text-purple-600">{avatarFallback}</AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate pr-2">{displayName}</h3>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{lastMessageTime}</span>
                  </div>

                  <p className="text-sm text-gray-600 dark:text-gray-300 truncate mt-1">
                    {lastMessage ? (
                      <>
                        <span className="text-xs text-gray-500 mr-1">
                          {lastMessage.sender_id === userId
                            ? "You:"
                            : `${otherParticipant.name?.split(" ")[0] || "User"}:`}
                        </span>
                        {lastMessage.content}
                      </>
                    ) : (
                      "Start a conversation"
                    )}
                  </p>
                </div>

                {conversation.unread_count > 0 && (
                  <Badge className="bg-purple-600 text-white rounded-full h-5 min-w-5 flex items-center justify-center">
                    {conversation.unread_count}
                  </Badge>
                )}
              </div>
            </Link>
          )
        })}
      </div>

      {/* Refresh button */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-center">
        <Button
          onClick={() => fetchConversations()}
          variant="outline"
          size="sm"
          className="text-purple-600 hover:bg-purple-50 w-full flex items-center justify-center"
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <span className="flex items-center justify-center gap-2">
              <RefreshCw className="h-3 w-3 animate-spin" />
              Refreshing...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <RefreshCw className="h-3 w-3" />
              Refresh
            </span>
          )}
        </Button>
      </div>
    </div>
  )
}
