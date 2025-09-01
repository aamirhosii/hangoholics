"use client"

import { useState, useEffect, useRef } from "react"
import { format, isToday, isYesterday, parseISO } from "date-fns"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { createClientSupabaseClient } from "@/lib/supabase"
import { ArrowLeft, Send, Trash2, User, AlertCircle, Clock, Loader2, MoreVertical, MessageSquare } from "lucide-react"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface SimpleConversationProps {
  conversationId: string
  userId: string
  initialConversation?: any
}

export default function SimpleConversation({ conversationId, userId, initialConversation }: SimpleConversationProps) {
  const [conversation, setConversation] = useState(initialConversation || null)
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(!initialConversation)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [messageToDelete, setMessageToDelete] = useState<any>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messageInputRef = useRef<HTMLTextAreaElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [shouldScrollToBottom, setShouldScrollToBottom] = useState(true)
  const [previousMessagesLength, setPreviousMessagesLength] = useState(0)
  const supabase = createClientSupabaseClient()
  const [isLoadingMessages, setIsLoadingMessages] = useState(true)

  const fetchConversation = async () => {
    try {
      setLoading(true)
      setIsLoadingMessages(true)
      setError(null)

      console.log("Fetching conversation:", conversationId, "for user:", userId)

      // Get the conversation details
      const { data: conversationData, error: conversationError } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", conversationId)
        .single()

      if (conversationError) {
        console.error("Error fetching conversation:", conversationError)
        setError("Failed to fetch conversation")
        setLoading(false)
        setIsLoadingMessages(false)
        return
      }

      console.log("Conversation data:", conversationData)

      // Get the participants
      const { data: participants, error: participantsError } = await supabase
        .from("conversation_participants")
        .select("user_id, joined_at, last_read_at")
        .eq("conversation_id", conversationId)

      if (participantsError) {
        console.error("Error fetching participants:", participantsError)
        setError("Failed to fetch participants")
        setLoading(false)
        setIsLoadingMessages(false)
        return
      }

      // Set loading to false after basic conversation data is loaded
      setLoading(false)

      console.log("Participants:", participants)

      // Get user details for all participants
      const userIds = participants.map((p) => p.user_id)
      const { data: users, error: usersError } = await supabase
        .from("users")
        .select("id, name, username, email, profile_picture")
        .in("id", userIds)

      if (usersError) {
        console.error("Error fetching user details:", usersError)
        setError("Failed to fetch user details")
        setIsLoadingMessages(false)
        return
      }

      console.log("Users:", users)

      // Create a map of user ID to user details
      const userMap = users.reduce((acc, user) => {
        acc[user.id] = user
        return acc
      }, {})

      // Get the messages
      const { data: messages, error: messagesError } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })

      if (messagesError) {
        console.error("Error fetching messages:", messagesError)
        setError("Failed to fetch messages")
        setIsLoadingMessages(false)
        return
      }

      console.log("Messages found:", messages?.length || 0, messages)
      setIsLoadingMessages(false)

      // Enrich messages with sender details
      const enrichedMessages = messages.map((message) => ({
        ...message,
        sender: userMap[message.sender_id] || { id: message.sender_id },
      }))

      console.log("Enriched messages:", enrichedMessages)

      // Get the other participant (for direct messages)
      const otherParticipant = participants.find((p) => p.user_id !== userId)?.user_id
      const otherParticipantDetails = otherParticipant ? userMap[otherParticipant] : null

      // Mark all messages as read
      await markAsRead()

      // Set the previous messages length to determine if we should auto-scroll
      setPreviousMessagesLength(conversation?.messages?.length || 0)

      const conversationWithMessages = {
        ...conversationData,
        participants: participants.map((p) => ({
          ...p,
          user: userMap[p.user_id] || { id: p.user_id },
        })),
        messages: enrichedMessages,
        otherParticipant: otherParticipantDetails,
      }

      console.log("Setting conversation with messages:", conversationWithMessages)
      setConversation(conversationWithMessages)
    } catch (err) {
      console.error("Error in fetchConversation:", err)
      setError("An unexpected error occurred")
      setLoading(false)
      setIsLoadingMessages(false)
    }
  }

  const markAsRead = async () => {
    try {
      // Mark all messages as read
      const { error: updateError } = await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", conversationId)
        .neq("sender_id", userId)
        .eq("is_read", false)

      if (updateError) {
        console.error("Error marking messages as read:", updateError)
      }

      // Update the last_read_at timestamp for the user
      const { error: updateParticipantError } = await supabase
        .from("conversation_participants")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)

      if (updateParticipantError) {
        console.error("Error updating last_read_at:", updateParticipantError)
      }
    } catch (err) {
      console.error("Error in markAsRead:", err)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || sending) return

    try {
      setSending(true)
      setError(null)
      setShouldScrollToBottom(true)

      const { data, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content: newMessage.trim(),
        })
        .select()
        .single()

      if (error) {
        console.error("Error sending message:", error)
        setError("Failed to send message")
        return
      }

      // Update the conversation's updated_at timestamp
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId)

      // Add the new message to the conversation
      if (conversation && data) {
        const newMessageWithSender = {
          ...data,
          sender: conversation.participants.find((p) => p.user_id === userId)?.user || { id: userId },
        }

        setPreviousMessagesLength(conversation.messages.length)

        setConversation({
          ...conversation,
          messages: [...conversation.messages, newMessageWithSender],
        })
      }

      setNewMessage("")
    } catch (err) {
      console.error("Error in handleSendMessage:", err)
      setError("An unexpected error occurred")
    } finally {
      setSending(false)
    }
  }

  const handleDeleteMessage = async (messageId) => {
    try {
      setIsDeleting(true)
      const { error } = await supabase.from("messages").delete().eq("id", messageId)

      if (error) {
        console.error("Error deleting message:", error)
        setError("Failed to delete message")
        return
      }

      // Remove the message from the conversation
      if (conversation) {
        setConversation({
          ...conversation,
          messages: conversation.messages.filter((msg) => msg.id !== messageId),
        })
      }
    } catch (err) {
      console.error("Error in handleDeleteMessage:", err)
      setError("An unexpected error occurred")
    } finally {
      setIsDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  // Handle scroll events to detect when user scrolls up
  const handleScroll = () => {
    if (messagesContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
      setShouldScrollToBottom(isAtBottom)
    }
  }

  useEffect(() => {
    if (!initialConversation) {
      console.log("Fetching conversation on mount")
      fetchConversation()
    }

    // Set up real-time subscription for new messages
    console.log("Setting up real-time subscription for conversation:", conversationId)
    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          console.log("Real-time message received:", payload)

          // Only fetch if the message is from someone else
          if (payload.new.sender_id !== userId) {
            console.log("Message is from someone else, updating UI")
            // Mark the message as read
            supabase
              .from("messages")
              .update({ is_read: true })
              .eq("id", payload.new.id)
              .then(() => {
                // Update the last_read_at timestamp
                return supabase
                  .from("conversation_participants")
                  .update({ last_read_at: new Date().toISOString() })
                  .eq("conversation_id", conversationId)
                  .eq("user_id", userId)
              })
              .catch((err) => console.error("Error marking message as read:", err))

            // Add the new message to the conversation
            if (conversation) {
              console.log("Adding new message to existing conversation")
              // Fetch the sender details
              supabase
                .from("users")
                .select("id, name, username, email, profile_picture")
                .eq("id", payload.new.sender_id)
                .single()
                .then(({ data: sender }) => {
                  const newMessage = {
                    ...payload.new,
                    sender: sender || { id: payload.new.sender_id },
                  }

                  setPreviousMessagesLength(conversation.messages.length)
                  console.log("Updating conversation with new message:", newMessage)

                  setConversation((prev) => ({
                    ...prev,
                    messages: [...prev.messages, newMessage],
                  }))
                })
                .catch((err) => console.error("Error fetching sender details:", err))
            } else {
              // If we don't have the conversation yet, fetch it
              console.log("No existing conversation, fetching full conversation")
              fetchConversation()
            }
          } else {
            console.log("Message is from current user, ignoring")
          }
        },
      )
      .subscribe((status) => {
        console.log("Subscription status:", status)
      })

    console.log("Subscription set up for channel:", `conversation:${conversationId}`)

    return () => {
      console.log("Cleaning up subscription")
      supabase.removeChannel(channel)
    }
  }, [conversationId, userId])

  // Scroll to bottom only when new messages are added or on initial load
  useEffect(() => {
    if (!conversation) return

    const currentMessagesLength = conversation.messages.length

    // Only scroll to bottom if:
    // 1. We should scroll to bottom (user hasn't scrolled up)
    // 2. There are new messages
    // 3. The new message is from the current user or we're at initial load
    if (shouldScrollToBottom && currentMessagesLength > previousMessagesLength) {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
      }
    }
  }, [conversation, shouldScrollToBottom, previousMessagesLength])

  // Mark messages as read when the component mounts
  useEffect(() => {
    if (conversationId && userId) {
      markAsRead()
    }
  }, [conversationId, userId])

  if (loading) {
    return (
      <div className="flex flex-col h-[calc(100vh-12rem)] bg-white dark:bg-gray-950 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        {/* Header skeleton */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/50 to-violet-50/50 dark:from-indigo-950/30 dark:to-violet-950/30 flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-5 w-40" />
        </div>

        {/* Messages skeleton */}
        <div className="flex-1 p-4 overflow-y-auto bg-gradient-to-b from-indigo-50/10 to-white dark:from-indigo-950/10 dark:to-gray-950">
          <div className="space-y-4">
            <div className="flex justify-start">
              <div className="flex items-end gap-2 max-w-[80%]">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-20 w-60 rounded-2xl" />
              </div>
            </div>
            <div className="flex justify-end">
              <div className="flex items-end gap-2 max-w-[80%]">
                <Skeleton className="h-16 w-48 rounded-2xl" />
              </div>
            </div>
            <div className="flex justify-start">
              <div className="flex items-end gap-2 max-w-[80%]">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-12 w-52 rounded-2xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Input skeleton */}
        <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/50 to-violet-50/50 dark:from-indigo-950/30 dark:to-violet-950/30">
          <div className="flex gap-2">
            <Skeleton className="h-10 flex-grow rounded-xl" />
            <Skeleton className="h-10 w-10 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 bg-white dark:bg-gray-950 rounded-xl border border-red-200 dark:border-red-900 shadow-sm text-center">
        <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
        <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>
        <Button onClick={fetchConversation} className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white">
          Try Again
        </Button>
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="p-6 bg-white dark:bg-gray-950 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm text-center">
        <p className="text-gray-500 dark:text-gray-400">Conversation not found</p>
        <Link
          href="/inbox"
          className="mt-4 inline-block px-4 py-2 bg-indigo-600 text-white rounded-full text-sm hover:bg-indigo-700 transition-colors"
        >
          Back to Inbox
        </Link>
      </div>
    )
  }

  // Group messages by date
  const groupedMessages = conversation.messages.reduce((groups, message) => {
    const date = new Date(message.created_at)
    const dateString = format(date, "yyyy-MM-dd")

    if (!groups[dateString]) {
      groups[dateString] = []
    }

    groups[dateString].push(message)
    return groups
  }, {})

  // Get display name for the conversation
  const otherParticipant = conversation.otherParticipant || {}
  let displayName = conversation.title || "Conversation"

  // If it's not a request, use the other participant's name
  if (
    !conversation.title?.startsWith("Join Request:") &&
    !conversation.title?.startsWith("Request to join") &&
    otherParticipant
  ) {
    displayName = otherParticipant.name || otherParticipant.username || otherParticipant.email?.split("@")[0] || "User"
  }

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] bg-white dark:bg-gray-950 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
      {/* Conversation header */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/50 to-violet-50/50 dark:from-indigo-950/30 dark:to-violet-950/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/inbox"
            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8 border-2 border-indigo-100 dark:border-indigo-800">
              <AvatarImage src={otherParticipant.profile_picture || "/placeholder.svg"} alt={displayName} />
              <AvatarFallback className="bg-gradient-to-br from-indigo-400 to-violet-500 dark:from-indigo-600 dark:to-violet-700 text-white">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <h2 className="font-medium text-gray-900 dark:text-gray-100">{displayName}</h2>
          </div>
        </div>

        {otherParticipant && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full h-8 w-8">
                      <MoreVertical className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-56 p-0" align="end">
                    <div className="p-3 border-b border-gray-100 dark:border-gray-800">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border-2 border-indigo-100 dark:border-indigo-800">
                          <AvatarImage src={otherParticipant.profile_picture || "/placeholder.svg"} alt={displayName} />
                          <AvatarFallback className="bg-gradient-to-br from-indigo-400 to-violet-500 dark:from-indigo-600 dark:to-violet-700 text-white">
                            {displayName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-gray-100">{displayName}</p>
                          {otherParticipant.username && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">@{otherParticipant.username}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="p-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-start text-left px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md"
                      >
                        <User className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-400" />
                        View Profile
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </TooltipTrigger>
              <TooltipContent>
                <p>Options</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 p-4 overflow-y-auto bg-gradient-to-b from-indigo-50/10 to-white dark:from-indigo-950/10 dark:to-gray-950"
        onScroll={handleScroll}
        style={{ maxHeight: "calc(100vh - 12rem - 120px)" }}
      >
        {isLoadingMessages ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="animate-spin h-8 w-8 border-4 border-indigo-300 border-t-transparent rounded-full mb-4"></div>
            <p className="text-gray-500 text-center">Loading messages...</p>
          </div>
        ) : Object.keys(groupedMessages).length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <MessageSquare className="h-12 w-12 text-indigo-200 mb-4" />
            <p className="text-gray-500 text-center">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([dateString, messages]) => {
            const date = new Date(dateString)
            let dateDisplay

            if (isToday(date)) {
              dateDisplay = "Today"
            } else if (isYesterday(date)) {
              dateDisplay = "Yesterday"
            } else {
              dateDisplay = format(date, "MMMM d, yyyy")
            }

            return (
              <div key={dateString} className="mb-4">
                {/* Date header - non-clickable */}
                <div className="flex justify-center mb-3">
                  <div className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300 text-xs rounded-full">
                    {dateDisplay}
                  </div>
                </div>

                {/* Messages for this date */}
                {messages.map((message) => {
                  const isCurrentUser = message.sender_id === userId
                  const sender = message.sender || {}
                  const senderName = sender.name || sender.username || "User"
                  const messageTime = format(parseISO(message.created_at), "h:mm a")

                  return (
                    <div key={message.id} className={`flex mb-3 ${isCurrentUser ? "justify-end" : "justify-start"}`}>
                      <div className="flex items-end gap-2 max-w-[80%]">
                        {/* Avatar for other user */}
                        {!isCurrentUser && (
                          <Avatar className="h-8 w-8 border-2 border-indigo-100 dark:border-indigo-800">
                            <AvatarImage src={sender.profile_picture || "/placeholder.svg"} alt={senderName} />
                            <AvatarFallback className="bg-gradient-to-br from-indigo-400 to-violet-500 dark:from-indigo-600 dark:to-violet-700 text-white">
                              {senderName.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        )}

                        <div className={`relative group ${isCurrentUser ? "order-1" : "order-2"}`}>
                          {/* Message bubble */}
                          <div
                            className={`p-3 rounded-2xl ${
                              isCurrentUser
                                ? "bg-gradient-to-r from-indigo-500 to-violet-500 dark:from-indigo-600 dark:to-violet-600 text-white rounded-tr-none"
                                : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-tl-none"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{message.content}</p>
                          </div>

                          {/* Time and options */}
                          <div
                            className={`flex items-center mt-1 text-xs text-gray-500 dark:text-gray-400 ${
                              isCurrentUser ? "justify-end" : "justify-start"
                            }`}
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            <span>{messageTime}</span>

                            {/* Delete option for current user's messages */}
                            {isCurrentUser && (
                              <AlertDialog
                                open={showDeleteDialog && messageToDelete?.id === message.id}
                                onOpenChange={(open) => {
                                  setShowDeleteDialog(open)
                                  if (!open) setMessageToDelete(null)
                                }}
                              >
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="ml-2 h-4 w-4 p-0 text-gray-400 hover:text-red-500 hover:bg-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setMessageToDelete(message)
                                      setShowDeleteDialog(true)
                                    }}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span className="sr-only">Delete</span>
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Message</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete this message? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel className="border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                                      Cancel
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteMessage(message.id)}
                                      className="bg-red-500 hover:bg-red-600 text-white"
                                    >
                                      {isDeleting ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                      ) : (
                                        <Trash2 className="h-4 w-4 mr-2" />
                                      )}
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <form
        onSubmit={handleSendMessage}
        className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/50 to-violet-50/50 dark:from-indigo-950/30 dark:to-violet-950/30"
      >
        <div className="flex gap-2">
          <Textarea
            ref={messageInputRef}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="resize-none border-2 border-indigo-100 dark:border-indigo-800 focus:border-indigo-300 dark:focus:border-indigo-700 focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-700 rounded-xl bg-white dark:bg-gray-900 min-h-[44px] py-3"
            rows={1}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSendMessage(e)
              }
            }}
          />
          <Button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-700 dark:hover:bg-indigo-800 text-white rounded-xl h-[44px] w-[44px] p-0 flex items-center justify-center"
          >
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </Button>
        </div>
      </form>
    </div>
  )
}
