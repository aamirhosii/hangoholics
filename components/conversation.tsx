"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Send, ArrowLeft } from "lucide-react"
import { format, parseISO } from "date-fns"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { sendMessage } from "@/actions/chat-actions"

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
  sender_name?: string
  sender_profile_picture?: string | null
}

interface ConversationProps {
  conversationId: string
}

export default function Conversation({ conversationId }: ConversationProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [otherUser, setOtherUser] = useState<{
    id: string
    name: string
    profile_picture: string | null
  } | null>(null)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    const fetchConversation = async () => {
      try {
        const supabase = createClientSupabaseClient()
        const { data: session, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          throw new Error("Error getting session")
        }

        if (!session.session) {
          setLoading(false)
          setError("You must be signed in to view this conversation")
          return
        }

        const currentUserId = session.session.user.id
        setUserId(currentUserId)

        // Get conversation details
        const { data: conversationData, error: conversationError } = await supabase
          .from("conversations")
          .select("*")
          .eq("id", conversationId)
          .single()

        if (conversationError) {
          throw new Error("Error fetching conversation")
        }

        // Determine the other user in the conversation
        const otherUserId =
          conversationData.user1_id === currentUserId ? conversationData.user2_id : conversationData.user1_id

        // Get other user details
        const { data: otherUserData, error: otherUserError } = await supabase
          .from("users")
          .select("id, name, profile_picture")
          .eq("id", otherUserId)
          .single()

        if (otherUserError) {
          throw new Error("Error fetching other user details")
        }

        setOtherUser(otherUserData)

        // Get messages for this conversation
        const { data: messagesData, error: messagesError } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true })

        if (messagesError) {
          throw new Error("Error fetching messages")
        }

        // Mark all messages as read
        if (messagesData && messagesData.length > 0) {
          const unreadMessages = messagesData.filter((msg) => msg.sender_id !== currentUserId && msg.read_at === null)

          if (unreadMessages.length > 0) {
            const unreadIds = unreadMessages.map((msg) => msg.id)
            await supabase.from("messages").update({ read_at: new Date().toISOString() }).in("id", unreadIds)
          }
        }

        // Fetch sender details for each message
        const messagesWithSenders = await Promise.all(
          messagesData.map(async (message) => {
            // If the sender is the current user, we already have the details
            if (message.sender_id === currentUserId) {
              return {
                ...message,
                sender_name: "You",
                sender_profile_picture: null, // We don't need the current user's profile picture
              }
            }

            // Otherwise, use the other user's details we already fetched
            return {
              ...message,
              sender_name: otherUserData.name,
              sender_profile_picture: otherUserData.profile_picture,
            }
          }),
        )

        setMessages(messagesWithSenders)
      } catch (err) {
        console.error("Error in Conversation:", err)
        setError(err instanceof Error ? err.message : "An unknown error occurred")
      } finally {
        setLoading(false)
      }
    }

    fetchConversation()

    // Set up real-time subscription for new messages
    const supabase = createClientSupabaseClient()
    const subscription = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          const newMessage = payload.new as Message

          // Only add the message if it's not from the current user (to avoid duplicates)
          if (newMessage.sender_id !== userId) {
            // Get sender details
            const { data: senderData } = await supabase
              .from("users")
              .select("name, profile_picture")
              .eq("id", newMessage.sender_id)
              .single()

            // Mark the message as read
            await supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("id", newMessage.id)

            setMessages((prev) => [
              ...prev,
              {
                ...newMessage,
                sender_name: senderData?.name || "Unknown",
                sender_profile_picture: senderData?.profile_picture || null,
              },
            ])
          }
        },
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [conversationId])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newMessage.trim() || !userId || !otherUser) return

    setSending(true)
    try {
      const result = await sendMessage(conversationId, userId, newMessage.trim())

      // Add the new message to the state
      setMessages((prev) => [
        ...prev,
        {
          id: result.messageId,
          conversation_id: conversationId,
          sender_id: userId,
          content: newMessage.trim(),
          created_at: new Date().toISOString(),
          sender_name: "You",
        },
      ])

      // Clear the input
      setNewMessage("")
    } catch (err) {
      console.error("Error sending message:", err)
      alert("Failed to send message. Please try again.")
    } finally {
      setSending(false)
    }
  }

  const formatMessageTime = (timeString: string) => {
    try {
      return format(parseISO(timeString), "h:mm a")
    } catch (error) {
      return timeString
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center p-4 border-b">
          <Button variant="ghost" size="icon" className="mr-2" onClick={() => router.push("/inbox")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="h-10 w-10 rounded-full bg-gray-200 animate-pulse mr-3"></div>
          <div className="h-5 w-32 bg-gray-200 animate-pulse"></div>
        </div>
        <div className="flex-1 p-4 overflow-y-auto">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : ""}`}>
                <div
                  className={`max-w-[70%] p-3 rounded-lg ${
                    i % 2 === 0 ? "bg-purple-100 rounded-tr-none" : "bg-gray-100 rounded-tl-none"
                  }`}
                >
                  <div className="h-4 w-32 bg-gray-200 animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center p-4 border-b">
          <Button variant="ghost" size="icon" className="mr-2" onClick={() => router.push("/inbox")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span>Error</span>
        </div>
        <div className="flex-1 p-4 flex items-center justify-center">
          <div className="text-red-500">{error}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center p-4 border-b">
        <Button variant="ghost" size="icon" className="mr-2" onClick={() => router.push("/inbox")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        {otherUser && (
          <Link href={`/profile/${otherUser.id}`} className="flex items-center">
            <Avatar className="h-10 w-10 mr-3 border-2 border-white shadow-sm">
              <AvatarImage src={otherUser.profile_picture || "/images/default-profile.png"} alt={otherUser.name} />
              <AvatarFallback className="bg-purple-100 text-purple-600">{otherUser.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="font-medium">{otherUser.name}</span>
          </Link>
        )}
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.sender_id === userId ? "justify-end" : "items-start"}`}>
              {message.sender_id !== userId && (
                <Avatar className="h-8 w-8 mr-2 border-2 border-white shadow-sm">
                  <AvatarImage
                    src={message.sender_profile_picture || "/images/default-profile.png"}
                    alt={message.sender_name || "User"}
                  />
                  <AvatarFallback className="bg-purple-100 text-purple-600">
                    {(message.sender_name || "U").charAt(0)}
                  </AvatarFallback>
                </Avatar>
              )}
              <div
                className={`max-w-[70%] p-3 rounded-lg ${
                  message.sender_id === userId
                    ? "bg-purple-100 text-purple-900 rounded-tr-none"
                    : "bg-gray-100 rounded-tl-none"
                }`}
              >
                <div className="text-sm">{message.content}</div>
                <div className="text-xs text-gray-500 mt-1 text-right">{formatMessageTime(message.created_at)}</div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <form onSubmit={handleSendMessage} className="p-4 border-t">
        <div className="flex gap-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="min-h-[60px] resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSendMessage(e)
              }
            }}
          />
          <Button
            type="submit"
            className="bg-purple-600 hover:bg-purple-700 text-white"
            disabled={!newMessage.trim() || sending}
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </form>
    </div>
  )
}
