"use client"

import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UserPlus, Check, X, MessageCircle } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { acceptEventRequest, rejectEventRequest } from "@/actions/event-actions"
import { useRouter } from "next/navigation"
import { findOrCreateConversation } from "@/actions/chat-actions"

export default function RequestsSection({ userId }: { userId: string }) {
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [processingIds, setProcessingIds] = useState<Record<string, boolean>>({})
  const router = useRouter()
  const supabase = createClientSupabaseClient()

  useEffect(() => {
    async function fetchRequests() {
      if (!userId) return

      setLoading(true)
      try {
        // Get all plans created by the user
        const { data: plans } = await supabase.from("plans").select("id").eq("user_id", userId)

        if (plans && plans.length > 0) {
          const planIds = plans.map((plan) => plan.id)

          // Get all pending requests for these plans
          const { data: requestsData, error } = await supabase
            .from("event_requests")
            .select("*, users(*), plans(*)")
            .in("plan_id", planIds)
            .eq("status", "pending")
            .order("created_at", { ascending: false })
            .limit(5) // Limit to 5 most recent requests

          if (error) throw error

          setRequests(requestsData || [])
        }
      } catch (err) {
        console.error("Error fetching requests:", err)
        setError("Failed to load requests")
      } finally {
        setLoading(false)
      }
    }

    fetchRequests()
  }, [userId, supabase])

  const handleAccept = async (requestId: string) => {
    setProcessingIds((prev) => ({ ...prev, [requestId]: true }))
    try {
      await acceptEventRequest(requestId, userId)
      // Remove the request from the list
      setRequests((prev) => prev.filter((req) => req.id !== requestId))
    } catch (err) {
      console.error("Error accepting request:", err)
      setError("Failed to accept request")
    } finally {
      setProcessingIds((prev) => ({ ...prev, [requestId]: false }))
    }
  }

  const handleReject = async (requestId: string) => {
    setProcessingIds((prev) => ({ ...prev, [requestId]: true }))
    try {
      await rejectEventRequest(requestId, userId)
      // Remove the request from the list
      setRequests((prev) => prev.filter((req) => req.id !== requestId))
    } catch (err) {
      console.error("Error rejecting request:", err)
      setError("Failed to reject request")
    } finally {
      setProcessingIds((prev) => ({ ...prev, [requestId]: false }))
    }
  }

  const handleMessage = async (requesterId: string) => {
    try {
      const result = await findOrCreateConversation(userId, requesterId)
      if (result.conversationId) {
        router.push(`/inbox/${result.conversationId}`)
      }
    } catch (err) {
      console.error("Error creating conversation:", err)
      setError("Failed to create conversation")
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <Card key={i} className="border-none shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gray-100 animate-pulse"></div>
                <div className="flex-1">
                  <div className="h-4 w-32 bg-gray-100 animate-pulse rounded mb-2"></div>
                  <div className="h-3 w-24 bg-gray-100 animate-pulse rounded"></div>
                </div>
                <div className="flex gap-2">
                  <div className="h-8 w-8 bg-gray-100 animate-pulse rounded"></div>
                  <div className="h-8 w-8 bg-gray-100 animate-pulse rounded"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-none shadow-sm">
        <CardContent className="p-4 text-center">
          <p className="text-red-500">{error}</p>
        </CardContent>
      </Card>
    )
  }

  if (requests.length === 0) {
    return (
      <Card className="border-none shadow-sm">
        <CardContent className="p-6 text-center">
          <UserPlus className="h-12 w-12 mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500">No pending requests</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {requests.map((request) => (
        <Card key={request.id} className="border-none shadow-sm hover:shadow-md transition-all">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-gray-200">
                <AvatarImage src={request.users?.profile_picture || ""} alt={request.users?.name || "User"} />
                <AvatarFallback className="bg-amber-100 text-amber-800">
                  {(request.users?.name || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800 truncate">
                  {request.users?.name || "User"} wants to join your plan
                </p>
                <p className="text-sm text-gray-500 truncate">{request.plans?.title}</p>
                {request.message && (
                  <p className="text-xs text-gray-500 italic mt-1 line-clamp-1">"{request.message}"</p>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-full text-[#9b7cb0] border-[#e5d5f0] hover:bg-[#f0e6f5] hover:text-[#9b7cb0]"
                  onClick={() => handleMessage(request.user_id)}
                >
                  <MessageCircle className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-full text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700"
                  onClick={() => handleAccept(request.id)}
                  disabled={processingIds[request.id]}
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8 rounded-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleReject(request.id)}
                  disabled={processingIds[request.id]}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
