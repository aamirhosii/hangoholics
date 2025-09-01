"use client"

import { useState, useEffect, memo } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  UserPlus,
  Users,
  CheckCircle,
  XCircle,
  MessageCircle,
  UserMinus,
  RefreshCcw,
  AlertCircle,
  Mail,
} from "lucide-react"
import { formatDistanceToNow, parseISO } from "date-fns"
import { useRouter } from "next/navigation"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { getSupabaseClient } from "@/lib/supabase-client"
import { findOrCreateConversation } from "@/actions/chat-actions"

interface EventManagementProps {
  planId: string
  userId: string
  maxParticipants: number | null
  onClose?: () => void
}

function EventManagement({ planId, userId, maxParticipants, onClose }: EventManagementProps) {
  const [requests, setRequests] = useState<any[]>([])
  const [participants, setParticipants] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedParticipant, setSelectedParticipant] = useState<any>(null)
  const [showRemoveDialog, setShowRemoveDialog] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [isAccepting, setIsAccepting] = useState(false)
  const [isRejecting, setIsRejecting] = useState(false)
  const [isMessaging, setIsMessaging] = useState(false)
  const [actionItemId, setActionItemId] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [showProfileDialog, setShowProfileDialog] = useState(false)
  const [selectedProfile, setSelectedProfile] = useState<any>(null)
  const router = useRouter()
  const supabase = getSupabaseClient()

  // Fetch plan requests using client-side Supabase
  const fetchPlanRequests = async (planId: string, userId: string) => {
    try {
      const { data, error } = await supabase
        .from("event_requests")
        .select("*, users(*)")
        .eq("plan_id", planId)
        .order("created_at", { ascending: false })

      if (error) throw error
      return data || []
    } catch (err) {
      console.error("Error fetching plan requests:", err)
      throw err
    }
  }

  // Fetch plan participants using client-side Supabase
  const fetchPlanParticipants = async (planId: string) => {
    try {
      const { data, error } = await supabase
        .from("event_participants")
        .select("*, users(*)")
        .eq("plan_id", planId)
        .order("joined_at", { ascending: false })

      if (error) throw error
      return data || []
    } catch (err) {
      console.error("Error fetching plan participants:", err)
      throw err
    }
  }

  // Accept event request using client-side Supabase
  const acceptEventRequestClient = async (requestId: string, userId: string) => {
    try {
      // Get the request details first
      const { data: requestData, error: requestError } = await supabase
        .from("event_requests")
        .select("*, plans(*)")
        .eq("id", requestId)
        .single()

      if (requestError) throw requestError
      if (!requestData) throw new Error("Request not found")

      // Check if the user is the plan owner
      if (requestData.plans.user_id !== userId) {
        throw new Error("Only the plan owner can accept requests")
      }

      // Update the request status to accepted
      const { error: updateError } = await supabase
        .from("event_requests")
        .update({ status: "accepted" })
        .eq("id", requestId)

      if (updateError) throw updateError

      // Add the user to participants
      const { error: participantError } = await supabase.from("event_participants").insert({
        plan_id: requestData.plan_id,
        user_id: requestData.user_id,
        joined_at: new Date().toISOString(),
      })

      if (participantError) throw participantError

      return { success: true }
    } catch (err) {
      console.error("Error accepting request:", err)
      throw err
    }
  }

  // Reject event request using client-side Supabase
  const rejectEventRequestClient = async (requestId: string, userId: string) => {
    try {
      // Get the request details first
      const { data: requestData, error: requestError } = await supabase
        .from("event_requests")
        .select("*, plans(*)")
        .eq("id", requestId)
        .single()

      if (requestError) throw requestError
      if (!requestData) throw new Error("Request not found")

      // Check if the user is the plan owner
      if (requestData.plans.user_id !== userId) {
        throw new Error("Only the plan owner can reject requests")
      }

      // Update the request status to rejected
      const { error: updateError } = await supabase
        .from("event_requests")
        .update({ status: "rejected" })
        .eq("id", requestId)

      if (updateError) throw updateError

      return { success: true }
    } catch (err) {
      console.error("Error rejecting request:", err)
      throw err
    }
  }

  // Remove event participant using client-side Supabase
  const removeEventParticipantClient = async (participantId: string, userId: string) => {
    try {
      // Get the participant details first
      const { data: participantData, error: participantError } = await supabase
        .from("event_participants")
        .select("*, plans(*)")
        .eq("id", participantId)
        .single()

      if (participantError) throw participantError
      if (!participantData) throw new Error("Participant not found")

      // Check if the user is the plan owner
      if (participantData.plans.user_id !== userId) {
        throw new Error("Only the plan owner can remove participants")
      }

      // Delete the participant
      const { error: deleteError } = await supabase.from("event_participants").delete().eq("id", participantId)

      if (deleteError) throw deleteError

      return { success: true }
    } catch (err) {
      console.error("Error removing participant:", err)
      throw err
    }
  }

  // Fetch data with optimizations
  const fetchData = async () => {
    if (!planId || !userId) {
      console.error("Missing plan ID or user ID", { planId, userId })
      setError("Missing plan ID or user ID")
      setLoading(false)
      return
    }

    setIsRefreshing(true)
    setError(null)

    try {
      console.log("Fetching event data with planId:", planId, "userId:", userId)

      // Fetch requests and participants in parallel with smaller payloads
      const [requestsData, participantsData] = await Promise.all([
        fetchPlanRequests(planId, userId),
        fetchPlanParticipants(planId),
      ])

      console.log("Fetched requests:", requestsData?.length || 0)
      console.log("Fetched participants:", participantsData?.length || 0)

      setRequests(requestsData || [])
      setParticipants(participantsData || [])
    } catch (err) {
      console.error("Error fetching event data:", err)
      setError(err instanceof Error ? err.message : "Failed to load event data")
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    if (planId && userId) {
      console.log("Initial fetch with planId:", planId, "userId:", userId)
      fetchData()
    } else {
      console.error("Missing planId or userId in EventManagement", { planId, userId })
      setLoading(false)
      setError("Missing plan ID or user ID")
    }
  }, [planId, userId])

  const handleAcceptRequest = async (requestId: string) => {
    if (!userId) {
      setError("User ID is missing. Please try signing in again.")
      return
    }

    setIsAccepting(true)
    setActionItemId(requestId)
    setError(null)

    try {
      await acceptEventRequestClient(requestId, userId)
      setSuccessMessage("Request accepted successfully")

      // Update the local state
      setRequests((prev) => prev.map((req) => (req.id === requestId ? { ...req, status: "accepted" } : req)))

      // Refresh the data after a short delay
      setTimeout(() => {
        fetchData()
        setSuccessMessage(null)
      }, 2000)
    } catch (err) {
      console.error("Error accepting request:", err)
      setError(err instanceof Error ? err.message : "Failed to accept request")
    } finally {
      setIsAccepting(false)
      setActionItemId(null)
    }
  }

  const handleRejectRequest = async (requestId: string) => {
    if (!userId) {
      setError("User ID is missing. Please try signing in again.")
      return
    }

    setIsRejecting(true)
    setActionItemId(requestId)
    setError(null)

    try {
      await rejectEventRequestClient(requestId, userId)
      setSuccessMessage("Request rejected successfully")

      // Update the local state
      setRequests((prev) => prev.map((req) => (req.id === requestId ? { ...req, status: "rejected" } : req)))

      // Refresh the data after a short delay
      setTimeout(() => {
        fetchData()
        setSuccessMessage(null)
      }, 2000)
    } catch (err) {
      console.error("Error rejecting request:", err)
      setError(err instanceof Error ? err.message : "Failed to reject request")
    } finally {
      setIsRejecting(false)
      setActionItemId(null)
    }
  }

  const handleRemoveParticipant = async () => {
    if (!selectedParticipant || !userId) {
      setError("Missing participant or user ID")
      return
    }

    setIsRemoving(true)
    setError(null)

    try {
      await removeEventParticipantClient(selectedParticipant.id, userId)
      setSuccessMessage("Participant removed successfully")

      // Update the local state
      setParticipants((prev) => prev.filter((p) => p.id !== selectedParticipant.id))

      setShowRemoveDialog(false)
      setSelectedParticipant(null)

      // Refresh the data after a short delay
      setTimeout(() => {
        fetchData()
        setSuccessMessage(null)
      }, 2000)
    } catch (err) {
      console.error("Error removing participant:", err)
      setError(err instanceof Error ? err.message : "Failed to remove participant")
    } finally {
      setIsRemoving(false)
    }
  }

  const handleMessageUser = async (participantUserId: string, userName: string) => {
    if (!planId || !userId) {
      setError("Missing plan ID or user ID")
      return
    }

    // Prevent messaging yourself
    if (participantUserId === userId) {
      setError("You cannot message yourself")
      setTimeout(() => setError(null), 3000)
      return
    }

    setIsMessaging(true)
    setActionItemId(participantUserId)
    setError(null)

    try {
      console.log(`Finding or creating conversation between ${userId} (host) and ${participantUserId} (participant)`)

      // Use the server action to find or create a conversation
      const result = await findOrCreateConversation(userId, participantUserId)

      if (result.error) {
        console.error("Error from findOrCreateConversation:", result.error)
        throw new Error(result.error)
      }

      if (!result.conversationId) {
        throw new Error("Failed to find or create conversation - no conversation ID returned")
      }

      setSuccessMessage("Opening conversation...")

      // Navigate to the conversation after a short delay
      setTimeout(() => {
        router.push(`/inbox/${result.conversationId}`)
      }, 1000)
    } catch (err) {
      console.error("Error creating conversation:", err)
      setError(err instanceof Error ? err.message : "Failed to create conversation")
      // Show error for longer time
      setTimeout(() => setError(null), 5000)
    } finally {
      setIsMessaging(false)
      setActionItemId(null)
    }
  }

  const openProfileDialog = (participant: any) => {
    setSelectedProfile(participant.users)
    setShowProfileDialog(true)
  }

  if (loading) {
    return (
      <div className="flex justify-center p-6">
        <div className="animate-spin h-8 w-8 border-4 border-gray-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  const pendingRequests = requests.filter((req) => req.status === "pending")
  const isFull = maxParticipants !== null && participants.length >= maxParticipants

  return (
    <div className="mt-6">
      {error && (
        <Alert variant="destructive" className="mb-4 border-2 border-red-200 rounded-xl">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {successMessage && (
        <Alert className="mb-4 bg-green-50 border-2 border-green-200 text-green-600 rounded-xl">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="participants" className="w-full">
        <TabsList className="grid grid-cols-2 mb-6 bg-gray-50 p-1 rounded-xl sticky top-0 z-10">
          <TabsTrigger
            value="participants"
            className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-gray-600 data-[state=active]:shadow-sm rounded-xl"
          >
            <Users className="h-4 w-4" />
            <span>Participants</span>
            <Badge className="bg-gray-100 text-gray-600 border-gray-200 rounded-full">{participants.length}</Badge>
          </TabsTrigger>
          <TabsTrigger
            value="requests"
            className="flex items-center gap-2 data-[state=active]:bg-white data-[state=active]:text-gray-600 data-[state=active]:shadow-sm rounded-xl"
          >
            <UserPlus className="h-4 w-4" />
            <span>Requests</span>
            {pendingRequests.length > 0 && (
              <Badge className="bg-gray-500 text-white rounded-full">{pendingRequests.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <div className="flex justify-between items-center mb-4">
          <div>
            {maxParticipants !== null && (
              <p className="text-sm text-gray-500">
                {participants.length} of {maxParticipants} participants
                {isFull && <span className="text-red-500 ml-2">(Full)</span>}
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={isRefreshing}
            className="border-2 border-gray-200 text-gray-600 hover:bg-gray-50 rounded-full"
          >
            {isRefreshing ? (
              <span className="flex items-center gap-1">
                <RefreshCcw className="h-3 w-3 animate-spin" />
                Refreshing...
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <RefreshCcw className="h-3 w-3" />
                Refresh
              </span>
            )}
          </Button>
        </div>

        <TabsContent value="participants" className="mt-0">
          {participants.length === 0 ? (
            <div className="text-center p-8 bg-white rounded-xl border-2 border-gray-200 shadow-sm">
              <Users className="h-12 w-12 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">No Participants Yet</h3>
              <p className="text-gray-500">When people join your event, they will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {participants.map((participant) => (
                <div
                  key={participant.id}
                  className="p-4 bg-white rounded-xl border-2 border-gray-100 shadow-sm hover:shadow transition-all"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <Avatar
                        className="h-10 w-10 cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => openProfileDialog(participant)}
                      >
                        {participant.users?.profile_picture ? (
                          <AvatarImage
                            src={participant.users.profile_picture || "/placeholder.svg"}
                            alt={participant.users?.name || "User"}
                          />
                        ) : (
                          <AvatarFallback className="bg-gray-200 text-gray-700">
                            {(participant.users?.name || "User").charAt(0).toUpperCase()}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div>
                        <h3 className="font-medium text-gray-800">
                          {participant.users?.name || participant.users?.username || "User"}
                        </h3>
                        <p className="text-xs text-gray-500">
                          Joined {formatDistanceToNow(parseISO(participant.joined_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {participant.user_id !== userId && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-2 border-gray-200 text-gray-600 hover:bg-gray-50 rounded-full"
                          onClick={() => handleMessageUser(participant.user_id, participant.users?.name || "User")}
                          disabled={isMessaging && actionItemId === participant.user_id}
                        >
                          {isMessaging && actionItemId === participant.user_id ? (
                            <RefreshCcw className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <MessageCircle className="h-3 w-3 mr-1" />
                          )}
                          Message
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-2 border-red-200 text-red-600 hover:bg-red-50 rounded-full"
                        onClick={() => {
                          setSelectedParticipant(participant)
                          setShowRemoveDialog(true)
                        }}
                      >
                        <UserMinus className="h-3 w-3 mr-1" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requests" className="mt-0">
          {requests.length === 0 ? (
            <div className="text-center p-8 bg-white rounded-xl border-2 border-gray-200 shadow-sm">
              <UserPlus className="h-12 w-12 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">No Requests Yet</h3>
              <p className="text-gray-500">When people request to join your event, they will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pb-4 px-1">
              {requests.map((request) => (
                <div
                  key={request.id}
                  className="p-3 bg-white rounded-xl border-2 border-gray-100 shadow-sm hover:shadow transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        className="h-10 w-10 cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => openProfileDialog({ users: request.users })}
                      >
                        {request.users?.profile_picture ? (
                          <AvatarImage
                            src={request.users.profile_picture || "/placeholder.svg"}
                            alt={request.users?.name || "User"}
                          />
                        ) : (
                          <AvatarFallback className="bg-gray-200 text-gray-700">
                            {(request.users?.name || "User").charAt(0).toUpperCase()}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium text-gray-800">
                            {request.users?.name || request.users?.username || "User"}
                          </h3>
                          <Badge
                            className={`${
                              request.status === "pending"
                                ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                                : request.status === "accepted"
                                  ? "bg-green-100 text-green-800 border-green-200"
                                  : "bg-gray-100 text-gray-800 border-gray-200"
                            } rounded-full`}
                          >
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500">
                          Requested {formatDistanceToNow(parseISO(request.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    {request.status === "pending" && (
                      <div className="flex gap-2 mt-2 sm:mt-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-2 border-green-200 text-green-600 hover:bg-green-50 rounded-full flex-1 sm:flex-none"
                          onClick={() => handleAcceptRequest(request.id)}
                          disabled={(isAccepting && actionItemId === request.id) || isFull}
                        >
                          {isAccepting && actionItemId === request.id ? (
                            <RefreshCcw className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <CheckCircle className="h-3 w-3 mr-1" />
                          )}
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-2 border-red-200 text-red-600 hover:bg-red-50 rounded-full flex-1 sm:flex-none"
                          onClick={() => handleRejectRequest(request.id)}
                          disabled={isRejecting && actionItemId === request.id}
                        >
                          {isRejecting && actionItemId === request.id ? (
                            <RefreshCcw className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <XCircle className="h-3 w-3 mr-1" />
                          )}
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                  {request.message && (
                    <div className="mt-3 pl-13 ml-13">
                      <p className="text-sm text-gray-600 border-l-2 border-gray-200 pl-3 py-1">{request.message}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Profile Dialog */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent className="bg-white rounded-xl border-2 border-gray-200 p-0 max-w-md">
          <div className="bg-gradient-to-r from-gray-600 to-gray-700 h-24 rounded-t-xl relative">
            <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
              <Avatar className="h-24 w-24 border-4 border-white">
                {selectedProfile?.profile_picture ? (
                  <AvatarImage
                    src={selectedProfile.profile_picture || "/placeholder.svg"}
                    alt={selectedProfile.name || "User"}
                  />
                ) : (
                  <AvatarFallback className="bg-gray-200 text-gray-700 text-xl">
                    {(selectedProfile?.name || selectedProfile?.username || "User").charAt(0).toUpperCase()}
                  </AvatarFallback>
                )}
              </Avatar>
            </div>
          </div>

          <DialogHeader className="pt-16 px-6">
            <DialogTitle className="text-center text-xl font-bold">{selectedProfile?.name || "User"}</DialogTitle>
            <DialogDescription className="text-center">
              {selectedProfile?.username ? `@${selectedProfile.username}` : "No username"}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-4">
            {selectedProfile?.bio && (
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-1">About</h4>
                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedProfile.bio}</p>
              </div>
            )}

            <div className="border-t border-gray-100 pt-4">
              <h4 className="text-sm font-medium text-gray-500 mb-3">Contact Information</h4>

              {selectedProfile?.email && (
                <div className="flex items-center gap-2 bg-gray-50 p-3 rounded-lg">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <span className="text-gray-700">{selectedProfile.email}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2 mt-4">
              {selectedProfile?.id && selectedProfile.id !== userId && (
                <Button
                  className="flex-1 bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-full"
                  onClick={() => {
                    setShowProfileDialog(false)
                    handleMessageUser(selectedProfile.id, selectedProfile.name || "User")
                  }}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Message
                </Button>
              )}

              <Button
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white rounded-full"
                onClick={() => setShowProfileDialog(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Participant Dialog */}
      <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
        <AlertDialogContent className="bg-white border-2 border-red-200 rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Participant</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {selectedParticipant?.users?.name || "this participant"} from your event?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-2 border-gray-200 text-gray-600 hover:bg-gray-50 rounded-full">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black rounded-full"
              onClick={handleRemoveParticipant}
              disabled={isRemoving}
            >
              {isRemoving ? "Removing..." : "Remove Participant"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add a close button if onClose is provided */}
      {onClose && (
        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={onClose} className="border-[#cdb4e0] text-gray-600 hover:bg-[#f5eefb]">
            Done
          </Button>
        </div>
      )}
    </div>
  )
}

export default memo(EventManagement)
