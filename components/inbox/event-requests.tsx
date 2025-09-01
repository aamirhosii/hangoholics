"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { CheckCircle, XCircle, AlertCircle, RefreshCw, UserPlus } from "lucide-react"
import { acceptEventRequestClient, rejectEventRequestClient } from "@/actions/client-event-actions"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import { format, parseISO } from "date-fns"
import type { EventRequest } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useRouter } from "next/navigation"

interface EventRequestsProps {
  searchTerm?: string
}

export default function EventRequests({ searchTerm = "" }: EventRequestsProps) {
  const [requests, setRequests] = useState<EventRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [userId, setUserId] = useState<string | null>(null)
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null)
  const { toast } = useToast()
  const router = useRouter()

  // Memoize pending requests to avoid recalculation on each render
  const pendingRequests = useMemo(() => {
    return requests.filter((request) => request.status === "pending")
  }, [requests])

  // Filter requests based on search term
  const filteredRequests = useMemo(() => {
    if (!searchTerm) return pendingRequests

    const searchLower = searchTerm.toLowerCase()
    return pendingRequests.filter((request) => {
      const planTitle = request.plans?.title?.toLowerCase() || ""
      const userName = request.users?.name?.toLowerCase() || ""
      const location = request.plans?.location?.toLowerCase() || ""
      const message = request.message?.toLowerCase() || ""

      return (
        planTitle.includes(searchLower) ||
        userName.includes(searchLower) ||
        location.includes(searchLower) ||
        message.includes(searchLower)
      )
    })
  }, [pendingRequests, searchTerm])

  useEffect(() => {
    let isMounted = true

    const fetchUserData = async () => {
      try {
        const supabase = createClientSupabaseClient()
        const { data, error } = await supabase.auth.getSession()

        if (!isMounted) return

        if (error) {
          console.error("Error getting session in EventRequests:", error)
          setError("Authentication error. Please try signing in again.")
          setLoading(false)
          return
        }

        if (data.session) {
          setUserId(data.session.user.id)
          fetchRequests(data.session.user.id)
        } else {
          setLoading(false)
          setError("You must be signed in to view requests")
        }
      } catch (err) {
        if (!isMounted) return
        console.error("Error fetching user data:", err)
        setLoading(false)
        setError("Failed to load user data")
      }
    }

    fetchUserData()

    return () => {
      isMounted = false
    }
  }, [])

  const fetchRequests = async (uid: string) => {
    if (!uid) {
      setError("User ID is missing. Please try signing in again.")
      setLoading(false)
      return
    }

    setLoading(true)

    try {
      const supabase = createClientSupabaseClient()

      // First, get all plan IDs created by the user
      const { data: planIds, error: planError } = await supabase.from("plans").select("id").eq("user_id", uid)

      if (planError) throw planError

      // If no plans found, return empty array
      if (!planIds || planIds.length === 0) {
        setRequests([])
        setLoading(false)
        return
      }

      // Extract just the IDs into an array
      const planIdArray = planIds.map((plan) => plan.id)

      // Now fetch all pending requests for these plans
      const { data: requestsData, error: requestsError } = await supabase
        .from("event_requests")
        .select(`
          id,
          plan_id,
          user_id,
          status,
          message,
          created_at
        `)
        .eq("status", "pending")
        .in("plan_id", planIdArray)
        .order("created_at", { ascending: false })

      if (requestsError) throw requestsError

      // If no requests found, return empty array
      if (!requestsData || requestsData.length === 0) {
        setRequests([])
        setLoading(false)
        return
      }

      // Fetch plan details separately
      const planPromises = requestsData.map(async (request) => {
        const { data: planData, error: planDataError } = await supabase
          .from("plans")
          .select("id, title, category, location, time") // Changed from event_date to time
          .eq("id", request.plan_id)
          .single()

        if (planDataError) {
          console.error(`Error fetching plan data for ${request.plan_id}:`, planDataError)
          return { ...request, plans: null }
        }

        return { ...request, plans: planData }
      })

      // Fetch user details separately
      const userPromises = requestsData.map(async (request) => {
        const { data: userData, error: userDataError } = await supabase
          .from("users")
          .select("id, name, email, profile_picture")
          .eq("id", request.user_id)
          .single()

        if (userDataError) {
          console.error(`Error fetching user data for ${request.user_id}:`, userDataError)
          return { ...request, users: null }
        }

        return { users: userData }
      })

      // Wait for all promises to resolve
      const planResults = await Promise.all(planPromises)
      const userResults = await Promise.all(userPromises)

      // Combine the results
      const combinedRequests = requestsData.map((request, index) => ({
        ...request,
        plans: planResults[index].plans,
        users: userResults[index].users,
      }))

      setRequests(combinedRequests)
      setError("")
    } catch (err) {
      console.error("Error fetching requests:", err)
      setError(err instanceof Error ? err.message : "Failed to load requests")
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (requestId: string) => {
    if (!userId) return

    setProcessingRequestId(requestId)
    try {
      // Use the client-side version of the function
      const result = await acceptEventRequestClient(requestId, userId)

      // Optimistically update the UI
      setRequests((prev) => prev.filter((request) => request.id !== requestId))

      toast({
        title: "Request accepted",
        description: result.message,
      })

      // Refresh the page to ensure all data is up to date
      router.refresh()
    } catch (err) {
      console.error("Error accepting request:", err)
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to accept request",
        variant: "destructive",
      })

      // Refresh data on error
      if (userId) fetchRequests(userId)
    } finally {
      setProcessingRequestId(null)
    }
  }

  const handleReject = async (requestId: string) => {
    if (!userId) return

    setProcessingRequestId(requestId)
    try {
      // Use the client-side version of the function
      const result = await rejectEventRequestClient(requestId, userId)

      // Optimistically update the UI
      setRequests((prev) => prev.filter((request) => request.id !== requestId))

      toast({
        title: "Request rejected",
        description: result.message,
      })

      // Refresh the page to ensure all data is up to date
      router.refresh()
    } catch (err) {
      console.error("Error rejecting request:", err)
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to reject request",
        variant: "destructive",
      })

      // Refresh data on error
      if (userId) fetchRequests(userId)
    } finally {
      setProcessingRequestId(null)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), "MMM d, yyyy 'at' h:mm a")
    } catch (error) {
      return dateString
    }
  }

  const handleRefresh = () => {
    if (userId) {
      fetchRequests(userId)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="animate-spin">
          <RefreshCw className="h-8 w-8 text-purple-400" />
        </div>
        <div className="text-gray-500">Loading requests...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <Alert variant="destructive" className="mb-4 rounded-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Error loading requests: {error}</AlertDescription>
        </Alert>

        <div className="text-center mt-4">
          <Button onClick={handleRefresh} className="bg-purple-600 hover:bg-purple-700 text-white">
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (pendingRequests.length === 0) {
    return (
      <div className="text-center p-8">
        <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
          <UserPlus className="h-8 w-8 text-purple-500" />
        </div>
        <h3 className="text-lg font-medium text-gray-800 mb-2">No pending requests</h3>
        <p className="text-gray-600 text-sm">When someone requests to join your plans, they'll appear here.</p>
      </div>
    )
  }

  if (filteredRequests.length === 0 && searchTerm) {
    return (
      <div className="p-6 text-center text-gray-500">
        <p>No requests match your search.</p>
      </div>
    )
  }

  return (
    <div className="p-4">
      <div className="space-y-4">
        {filteredRequests.map((request) => (
          <div
            key={request.id}
            className="p-4 border border-gray-200 rounded-md bg-white shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-medium text-gray-900">{request.plans?.title || "Unknown Plan"}</h3>
                <div className="text-sm text-gray-500 mt-1">
                  {request.plans?.time ? formatDate(request.plans.time) : "No date"} •{" "}
                  {request.plans?.location || "No location"}
                </div>
              </div>
              <Badge className="bg-purple-100 text-purple-800 border-purple-200">
                {request.plans?.category || "Uncategorized"}
              </Badge>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                <AvatarImage
                  src={request.users?.profile_picture || "/images/default-profile.png"}
                  alt={request.users?.name || "User"}
                />
                <AvatarFallback className="bg-purple-100 text-purple-600">
                  {request.users?.name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-medium">{request.users?.name || "Unknown User"}</div>
                <div className="text-sm text-gray-500">Requested {formatDate(request.created_at)}</div>
              </div>
            </div>

            {request.message && (
              <div className="mt-3 text-sm text-gray-600 bg-gray-50 p-3 rounded-md">"{request.message}"</div>
            )}

            <div className="flex gap-2 mt-4 justify-end">
              <Button
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => handleReject(request.id)}
                disabled={processingRequestId === request.id}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Decline
              </Button>
              <Button
                size="sm"
                className="bg-purple-600 hover:bg-purple-700 text-white"
                onClick={() => handleAccept(request.id)}
                disabled={processingRequestId === request.id}
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Accept
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
