"use client"

import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Loader2, Calendar, MapPin, Clock, DollarSign, Check, X, UserCheck } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { useToast } from "@/hooks/use-toast"

interface IncomingRequestsProps {
  userId: string
  onCountUpdate?: () => void
  searchTerm?: string
}

export default function IncomingRequests({ userId, onCountUpdate, searchTerm = "" }: IncomingRequestsProps) {
  const [loading, setLoading] = useState(true)
  const [requests, setRequests] = useState<any[]>([])
  const [processingIds, setProcessingIds] = useState<string[]>([])
  const { toast } = useToast()
  const supabase = createClientSupabaseClient()

  const fetchRequests = async () => {
    try {
      setLoading(true)

      // Get all requests where the user is the requester
      const { data, error } = await supabase
        .from("event_requests")
        .select(`
          id,
          status,
          created_at,
          plan_id,
          plans:plan_id (
            id,
            title,
            description,
            location,
            time,
            cost,
            user_id,
            user_name
          )
        `)
        .eq("requester_id", userId)
        .eq("status", "pending")
        .order("created_at", { ascending: false })

      if (error) {
        console.error("Error fetching requests:", error)
        return
      }

      // Filter by search term if provided
      let filteredRequests = data || []
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        filteredRequests = filteredRequests.filter(
          (request) =>
            request.plans?.title?.toLowerCase().includes(term) ||
            request.plans?.description?.toLowerCase().includes(term) ||
            request.plans?.location?.toLowerCase().includes(term) ||
            request.plans?.user_name?.toLowerCase().includes(term),
        )
      }

      setRequests(filteredRequests)

      if (onCountUpdate) {
        onCountUpdate()
      }
    } catch (error) {
      console.error("Error in fetchRequests:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (userId) {
      fetchRequests()
    }
  }, [userId, searchTerm])

  // Set up real-time subscription for event requests
  useEffect(() => {
    const channel = supabase
      .channel("event_requests_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "event_requests",
          filter: `requester_id=eq.${userId}`,
        },
        () => {
          fetchRequests()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  const handleAccept = async (requestId: string) => {
    try {
      setProcessingIds((prev) => [...prev, requestId])

      const { error } = await supabase.from("event_requests").update({ status: "accepted" }).eq("id", requestId)

      if (error) {
        console.error("Error accepting request:", error)
        toast({
          title: "Error",
          description: "Failed to accept the invitation. Please try again.",
          variant: "destructive",
        })
        return
      }

      toast({
        title: "Success",
        description: "You've accepted the invitation!",
      })

      // Refresh the list
      fetchRequests()
    } catch (error) {
      console.error("Error in handleAccept:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessingIds((prev) => prev.filter((id) => id !== requestId))
    }
  }

  const handleDecline = async (requestId: string) => {
    try {
      setProcessingIds((prev) => [...prev, requestId])

      const { error } = await supabase.from("event_requests").update({ status: "declined" }).eq("id", requestId)

      if (error) {
        console.error("Error declining request:", error)
        toast({
          title: "Error",
          description: "Failed to decline the invitation. Please try again.",
          variant: "destructive",
        })
        return
      }

      toast({
        title: "Success",
        description: "You've declined the invitation.",
      })

      // Refresh the list
      fetchRequests()
    } catch (error) {
      console.error("Error in handleDecline:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessingIds((prev) => prev.filter((id) => id !== requestId))
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    )
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center p-4">
        <div className="bg-blue-100 p-3 rounded-full mb-4">
          <UserCheck className="h-6 w-6 text-blue-500" />
        </div>
        <h3 className="text-lg font-medium mb-1">No invitations</h3>
        <p className="text-gray-500 max-w-md">
          You don't have any pending invitations to events. When someone invites you to their plan, it will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-gray-100">
      {requests.map((request) => (
        <div key={request.id} className="p-4 hover:bg-gray-50 transition-colors">
          <div className="flex items-start gap-4">
            <Avatar className="h-10 w-10">
              <AvatarImage src="/images/default-profile.png" alt={request.plans?.user_name || "User"} />
              <AvatarFallback>{(request.plans?.user_name || "U").charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <div className="font-medium text-sm">{request.plans?.user_name || "User"} invited you to:</div>
                <div className="text-xs text-gray-500">
                  {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                </div>
              </div>

              <h4 className="font-semibold text-base mb-2">{request.plans?.title}</h4>

              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="flex items-center text-xs text-gray-500">
                  <Calendar className="h-3.5 w-3.5 mr-1.5" />
                  <span>{new Date(request.plans?.time).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center text-xs text-gray-500">
                  <Clock className="h-3.5 w-3.5 mr-1.5" />
                  <span>
                    {new Date(request.plans?.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <div className="flex items-center text-xs text-gray-500">
                  <MapPin className="h-3.5 w-3.5 mr-1.5" />
                  <span className="truncate">{request.plans?.location}</span>
                </div>
                {request.plans?.cost && (
                  <div className="flex items-center text-xs text-gray-500">
                    <DollarSign className="h-3.5 w-3.5 mr-1.5" />
                    <span>{request.plans?.cost}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="default"
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => handleAccept(request.id)}
                  disabled={processingIds.includes(request.id)}
                >
                  {processingIds.includes(request.id) ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                  ) : (
                    <Check className="h-3.5 w-3.5 mr-1" />
                  )}
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleDecline(request.id)}
                  disabled={processingIds.includes(request.id)}
                >
                  {processingIds.includes(request.id) ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                  ) : (
                    <X className="h-3.5 w-3.5 mr-1" />
                  )}
                  Decline
                </Button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
