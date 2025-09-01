"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { format, parseISO } from "date-fns"
import type { Plan } from "@/lib/types"
import {
  UserIcon,
  MessageCircle,
  UserPlus,
  CheckCircle2,
  ArrowRight,
  Mail,
  Info,
  DollarSign,
  UserPlus2,
  UserMinus2,
  Users,
  AlertCircle,
  Loader,
  ExternalLink,
  MapPin,
  X,
  Calendar,
  Clock,
} from "lucide-react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import { useRouter } from "next/navigation"
import { findOrCreateConversation } from "@/actions/chat-actions"
import { createEventRequest } from "@/actions/event-actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { MapDisplay } from "@/components/ui/map-display"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Import the recordClientPlanInteraction function for view tracking
import { recordClientPlanInteraction } from "@/actions/client-analytics-actions"

// Add these imports at the top of the file
import { followUser, unfollowUser, getFollowCounts, checkFollowStatus } from "@/actions/follow-actions"

// Add this new import for the client-safe participants function
import { getClientPlanParticipants, checkClientUserRequestStatus } from "@/actions/client-actions"

interface PlanDetailDialogProps {
  plan: Plan | null
  isOpen: boolean
  onClose: () => void
  isStatic?: boolean
}

export default function PlanDetailDialog({ plan, isOpen, onClose, isStatic = false }: PlanDetailDialogProps) {
  // Fix: Use useRouter directly as a hook, not inside useState
  const router = useRouter()
  const supabase = createClientSupabaseClient()

  const [activeTab, setActiveTab] = useState<"details" | "profile">("details")
  const [message, setMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [requestStatus, setRequestStatus] = useState<
    "none" | "pending" | "accepted" | "rejected" | "participant" | "withdrawn"
  >("none")
  const [creatorProfile, setCreatorProfile] = useState<any>(null)
  const [participants, setParticipants] = useState<any[]>([])
  const [isLoadingParticipants, setIsLoadingParticipants] = useState(false)

  // Check if user is authenticated
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [currentUserName, setCurrentUserName] = useState<string | null>(null)
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null)
  const [isHost, setIsHost] = useState(false)

  // Add these state variables inside the component function
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [followCounts, setFollowCounts] = useState({ followers: 0, following: 0 })
  const [followError, setFollowError] = useState("")
  const [isLoading, setIsLoading] = useState(true)

  // Lazy load the map only when needed
  const [showMap, setShowMap] = useState(false)

  // Show map after a short delay to improve initial loading time
  useEffect(() => {
    if (isOpen && plan?.latitude && plan?.longitude) {
      const timer = setTimeout(() => {
        setShowMap(true)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      setShowMap(false)
    }
  }, [isOpen, plan?.latitude, plan?.longitude])

  // Fetch creator profile - optimized with useCallback
  const fetchCreatorProfile = useCallback(
    async (userId: string) => {
      if (!userId) return

      try {
        // Check if we already have the profile data to avoid unnecessary fetches
        if (creatorProfile?.id === userId) return

        const { data, error } = await supabase
          .from("users")
          .select("id, name, email, username, profile_picture, bio")
          .eq("id", userId)
          .single()

        if (error) {
          console.error("Error fetching creator profile:", error)
          return
        }

        setCreatorProfile(data)
      } catch (err) {
        console.error("Error in fetchCreatorProfile:", err)
      }
    },
    [supabase, creatorProfile],
  )

  // Fetch participants - optimized with useCallback
  const fetchParticipants = useCallback(
    async (planId: string) => {
      if (!planId) return

      setIsLoadingParticipants(true)
      try {
        // Use a more efficient query with fewer fields
        const participantsData = await getClientPlanParticipants(planId)

        // Process participants only if we have data
        if (participantsData && participantsData.length > 0) {
          // Check if the host is already in the participants list
          const hostIsInList = participantsData.some((p) => p.user_id === plan?.user_id)

          // If the host isn't in the list, add them manually to ensure they're counted
          if (!hostIsInList && plan?.user_id) {
            // Create a virtual participant entry for the host
            const hostParticipant = {
              id: "host-" + plan.user_id,
              user_id: plan.user_id,
              plan_id: planId,
              joined_at: plan.created_at || new Date().toISOString(),
              users: {
                id: plan.user_id,
                name: plan.user_name || "Host",
                email: creatorProfile?.email || "",
                username: creatorProfile?.username || "",
                profile_picture: creatorProfile?.profile_picture || null,
              },
              is_host: true, // Custom flag to identify the host
            }

            // Add the host to the beginning of the participants array
            setParticipants([hostParticipant, ...participantsData])
          } else {
            // Mark the host in the existing list
            const updatedParticipants = participantsData.map((p) => ({
              ...p,
              is_host: p.user_id === plan?.user_id,
            }))

            // Sort to ensure host is first
            updatedParticipants.sort((a, b) => (a.is_host ? -1 : b.is_host ? 1 : 0))

            setParticipants(updatedParticipants)
          }
        } else {
          // If no participants, just set an array with the host
          if (plan?.user_id) {
            // Always include the host as a participant even if there are no other participants
            const hostParticipant = {
              id: "host-" + plan.user_id,
              user_id: plan.user_id,
              plan_id: planId,
              joined_at: plan.created_at || new Date().toISOString(),
              users: {
                id: plan.user_id,
                name: plan.user_name || "Host",
                email: creatorProfile?.email || "",
                username: creatorProfile?.username || "",
                profile_picture: creatorProfile?.profile_picture || null,
              },
              is_host: true, // Custom flag to identify the host
            }
            setParticipants([hostParticipant])
          } else {
            setParticipants([])
          }
        }
      } catch (err) {
        console.error("Error fetching participants:", err)
        // Even if there's an error, ensure the host is included
        if (plan?.user_id) {
          const hostParticipant = {
            id: "host-" + plan.user_id,
            user_id: plan.user_id,
            plan_id: planId,
            joined_at: plan.created_at || new Date().toISOString(),
            users: {
              id: plan.user_id,
              name: plan.user_name || "Host",
              email: creatorProfile?.email || "",
              username: creatorProfile?.username || "",
              profile_picture: creatorProfile?.profile_picture || null,
            },
            is_host: true,
          }
          setParticipants([hostParticipant])
        } else {
          setParticipants([])
        }
      } finally {
        setIsLoadingParticipants(false)
      }
    },
    [plan?.user_id, plan?.created_at, creatorProfile],
  )

  // Check authentication status when dialog opens - optimized
  useEffect(() => {
    if (!isOpen || !plan) {
      // Don't run if dialog is closed or no plan
      return
    }

    const checkAuth = async () => {
      setIsLoading(true)

      try {
        const { data } = await supabase.auth.getSession()
        const isAuth = !!data.session
        setIsAuthenticated(isAuth)

        if (isAuth) {
          const userId = data.session.user.id
          setCurrentUserId(userId)
          setCurrentUserName(data.session.user.user_metadata?.name || data.session.user.email?.split("@")[0])
          setCurrentUserEmail(data.session.user.email)

          // Check if current user is the host
          setIsHost(userId === plan.user_id)

          // Ensure user exists in the users table
          await ensureUserExists(data.session.user)

          // Check if the user has already requested to join this plan
          if (plan.id) {
            try {
              // Use the client-safe version
              const result = await checkClientUserRequestStatus(plan.id, userId)
              setRequestStatus(result.status as any)
            } catch (err) {
              console.error("Error checking request status:", err)
            }
          }
        } else {
          // Reset states if not authenticated
          setCurrentUserId(null)
          setCurrentUserName(null)
          setCurrentUserEmail(null)
          setRequestStatus("none")
          setIsHost(false)
        }

        // Fetch creator profile and participants in parallel
        if (plan.user_id) {
          fetchCreatorProfile(plan.user_id)
        }

        if (plan.id) {
          fetchParticipants(plan.id)
        }
      } catch (error) {
        console.error("Error checking auth:", error)
        setIsAuthenticated(false)
        setRequestStatus("none")
        setIsHost(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [isOpen, plan, supabase.auth, fetchCreatorProfile, fetchParticipants])

  // Track plan view when dialog opens
  useEffect(() => {
    if (isOpen && plan?.id) {
      // Record the view using the client version
      recordClientPlanInteraction(plan.id, "view")
        .then((result) => {
          console.log("[PLAN DIALOG] View recorded successfully:", result)
        })
        .catch((err) => {
          console.error("[PLAN DIALOG] Error recording view:", err)
        })
    }
  }, [isOpen, plan?.id])

  // Helper function to ensure the user exists in the users table
  const ensureUserExists = async (user: any) => {
    if (!user || !user.id) return

    try {
      // Check if user exists in users table
      const { data, error } = await supabase.from("users").select("id").eq("id", user.id).single()

      if (error && error.code !== "PGRST116") {
        // PGRST116 is "not found"
        console.error("Error checking if user exists:", error)
        return
      }

      // If user doesn't exist, create them
      if (!data) {
        console.log("Creating user record for authenticated user:", user.id)

        const { error: insertError } = await supabase.from("users").insert({
          id: user.id,
          name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
          email: user.email || `${user.id}@example.com`,
          username: user.user_metadata?.username || `user_${user.id.substring(0, 8)}`,
          password: "placeholder", // This is just a placeholder as we're using Supabase Auth
        })

        if (insertError) {
          console.error("Error creating user record:", insertError)
        }
      }
    } catch (err) {
      console.error("Error in ensureUserExists:", err)
    }
  }

  // Refresh participants when request status changes
  useEffect(() => {
    if (plan?.id && (requestStatus === "accepted" || requestStatus === "participant")) {
      fetchParticipants(plan.id)
    }
  }, [requestStatus, plan?.id, fetchParticipants])

  // Add this effect to check follow status when the profile tab is active
  useEffect(() => {
    const checkFollow = async () => {
      if (activeTab === "profile" && plan?.user_id && isAuthenticated && currentUserId && !isHost) {
        try {
          setFollowLoading(true)

          // Check follow status
          const status = await checkFollowStatus(plan.user_id)
          setIsFollowing(status.isFollowing)

          // Get follow counts
          const counts = await getFollowCounts(plan.user_id)
          setFollowCounts(counts)

          setFollowError("")
        } catch (error) {
          console.error("Error checking follow status:", error)
          setFollowError("Failed to check follow status")
        } finally {
          setFollowLoading(false)
        }
      }
    }

    checkFollow()
  }, [activeTab, plan?.user_id, isAuthenticated, currentUserId, isHost])

  // Add this function to handle follow/unfollow
  const handleFollowToggle = async () => {
    if (!isAuthenticated || !currentUserId || !plan?.user_id) {
      // Prompt user to sign in
      onClose()
      router.push("/?signin=true")
      return
    }

    setFollowLoading(true)
    setFollowError("")

    try {
      if (isFollowing) {
        const result = await unfollowUser(plan.user_id, currentUserId)
        if (result.success) {
          setIsFollowing(false)
          setFollowCounts((prev) => ({ ...prev, followers: Math.max(0, prev.followers - 1) }))
        } else {
          setFollowError(result.error || "Failed to unfollow user")
        }
      } else {
        const result = await followUser(plan.user_id, currentUserId)
        if (result.success) {
          setIsFollowing(true)
          setFollowCounts((prev) => ({
            ...prev,
            followers: prev.followers + 1,
          }))
        } else {
          setFollowError(result.error || "Failed to follow user")
        }
      }
    } catch (error) {
      console.error("Error toggling follow:", error)
      setFollowError("An unexpected error occurred")
    } finally {
      setFollowLoading(false)
    }
  }

  if (!plan) return null

  // Calculate attendance stats - ensure we're counting the host
  const totalParticipants = participants.length
  const maxParticipants = plan.max_participants || 0
  const availableSpots = maxParticipants > 0 ? maxParticipants - totalParticipants : null
  const isEventFull = maxParticipants > 0 && totalParticipants >= maxParticipants

  // Format date and time
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date specified"
      const date = parseISO(dateString)
      return format(date, "EEEE, MMMM d, yyyy")
    } catch (error) {
      return "Invalid date"
    }
  }

  const formatEventTime = (dateString: string) => {
    try {
      if (!dateString) return "No time specified"
      const date = parseISO(dateString)
      return format(date, "h:mm a")
    } catch (error) {
      return "Invalid time"
    }
  }

  // Format cost display
  const formatCost = (cost: number | null | undefined) => {
    if (cost === null || cost === undefined) return "Cost not specified"
    if (cost === 0) return "Free"
    return `$${cost.toFixed(2)}`
  }

  // Get category icon and color
  const getCategoryDetails = (category: string) => {
    switch (category?.toLowerCase()) {
      case "social":
        return { icon: "🎭", color: "bg-slate-800", textColor: "text-slate-800", bgLight: "bg-slate-50" }
      case "sports":
        return { icon: "⚽", color: "bg-teal-600", textColor: "text-teal-600", bgLight: "bg-teal-50" }
      case "food":
        return { icon: "🍔", color: "bg-amber-600", textColor: "text-amber-600", bgLight: "bg-amber-50" }
      case "entertainment":
        return { icon: "🎬", color: "bg-rose-600", textColor: "text-rose-600", bgLight: "bg-rose-50" }
      case "education":
        return { icon: "📚", color: "bg-sky-600", textColor: "text-sky-600", bgLight: "bg-sky-50" }
      case "business":
        return { icon: "💼", color: "bg-slate-600", textColor: "text-slate-600", bgLight: "bg-slate-50" }
      case "travel":
        return { icon: "✈️", color: "bg-cyan-600", textColor: "text-cyan-600", bgLight: "bg-cyan-50" }
      case "video games":
        return { icon: "🎮", color: "bg-slate-700", textColor: "text-slate-700", bgLight: "bg-slate-50" }
      case "other":
        return { icon: "📌", color: "bg-neutral-700", textColor: "text-neutral-700", bgLight: "bg-neutral-50" }
      default:
        return { icon: "📅", color: "bg-slate-800", textColor: "text-slate-800", bgLight: "bg-slate-50" }
    }
  }

  const categoryDetails = getCategoryDetails(plan.category)

  // Handle contact form submission
  const handleContactSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setIsSubmitting(true)
    setError("")
    setSuccess(false)

    try {
      if (!isAuthenticated) {
        // Prompt user to sign in
        onClose()
        router.push("/?signin=true")
        return
      }

      if (!currentUserId) {
        throw new Error("You must be signed in to send a message")
      }

      if (!plan.user_id) {
        throw new Error("Cannot identify the plan creator")
      }

      // Prevent messaging yourself
      if (currentUserId === plan.user_id) {
        throw new Error("You cannot message yourself as the host")
      }

      console.log("Finding or creating conversation between", currentUserId, "and", plan.user_id)

      // Find or create a conversation with the plan creator
      const result = await findOrCreateConversation(currentUserId, plan.user_id)

      if (result.error) {
        throw new Error(result.error)
      }

      if (!result.conversationId) {
        throw new Error("Failed to find or create conversation - no ID returned")
      }

      setSuccess(true)
      setMessage("")

      // Close the dialog and redirect to the conversation
      onClose()
      router.push(`/inbox/${result.conversationId}`)
    } catch (error) {
      console.error("Error sending message:", error)
      setError(error instanceof Error ? error.message : "Failed to send message. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle join request submission
  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")
    setSuccess(false)

    try {
      if (!isAuthenticated) {
        // Prompt user to sign in
        onClose()
        router.push("/?signin=true")
        return
      }

      if (!currentUserId) {
        throw new Error("You must be signed in to join a plan")
      }

      if (!plan.id) {
        throw new Error("Cannot identify the plan")
      }

      // Prevent joining your own event
      if (isHost || currentUserId === plan.user_id) {
        throw new Error("You cannot join your own event as you are already the host")
      }

      // Check if event is full
      if (isEventFull) {
        throw new Error("This event is already full")
      }

      console.log("Sending join request for plan:", plan.id, "from user:", currentUserId)

      // Create a request to join the event
      const result = await createEventRequest(plan.id, currentUserId, message)

      if (result.error) {
        throw new Error(result.error)
      }

      setSuccess(true)
      setMessage("")
      // After setting requestStatus to "pending"
      setRequestStatus("pending")

      // Refresh participants list to ensure counts are accurate
      if (plan.id) {
        fetchParticipants(plan.id)
      }

      // After 2 seconds, close the dialog
      setTimeout(() => {
        onClose()
      }, 2000)
    } catch (error) {
      console.error("Error sending join request:", error)
      setError(error instanceof Error ? error.message : "Failed to send join request. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2)
  }

  // Check if we have valid coordinates for the map
  const hasValidCoordinates = Boolean(plan.latitude && plan.longitude)

  const dialogContent = (
    <>
      {/* Close button - only show in non-static mode */}
      {!isStatic && (
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-50 bg-white/90 backdrop-blur-sm rounded-full p-1.5 shadow-md hover:bg-white transition-colors"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5 text-gray-500" />
        </button>
      )}

      {/* Category Banner */}
      <div className={`${categoryDetails.color} w-full p-6 text-white relative`}>
        <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm px-3 py-1 text-sm mb-2">
          <span className="mr-1">{categoryDetails.icon}</span> {plan.category || "Event"}
        </Badge>
        <h1 className="text-2xl font-bold mb-2 tracking-tight">{plan.title}</h1>
        <p className="text-white/90 text-sm line-clamp-2 font-light">{plan.description}</p>
      </div>

      {/* Main Content */}
      <div className="p-0">
        <Tabs defaultValue="details" className="w-full">
          <TabsList className="w-full grid grid-cols-2 bg-white border-b border-gray-200 rounded-none p-0">
            <TabsTrigger
              value="details"
              className="py-3 rounded-none data-[state=active]:bg-white data-[state=active]:text-slate-800 data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-slate-800 font-medium"
            >
              <Info className="h-4 w-4 mr-2" />
              Details
            </TabsTrigger>
            <TabsTrigger
              value="profile"
              className="py-3 rounded-none data-[state=active]:bg-white data-[state=active]:text-slate-800 data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-slate-800 font-medium"
            >
              <UserIcon className="h-4 w-4 mr-2" />
              Host Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="p-0 focus-visible:outline-none focus-visible:ring-0">
            {/* Key Details Section */}
            <div className="grid grid-cols-3 gap-0">
              <div className="p-6 flex flex-col items-center justify-center border-r border-gray-100">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mb-3">
                  <Calendar className="h-6 w-6 text-slate-700" />
                </div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 font-medium">Date</p>
                <p className="font-medium text-center text-gray-800">{formatEventDate(plan.time)}</p>
              </div>

              <div className="p-6 flex flex-col items-center justify-center border-r border-gray-100">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mb-3">
                  <Clock className="h-6 w-6 text-slate-700" />
                </div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 font-medium">Time</p>
                <p className="font-medium text-center text-gray-800">{formatEventTime(plan.time)}</p>
              </div>

              <div className="p-6 flex flex-col items-center justify-center">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mb-3">
                  <DollarSign className="h-6 w-6 text-slate-700" />
                </div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 font-medium">Cost</p>
                <p className="font-medium text-center text-gray-800">
                  {plan.cost === 0 ? (
                    <span className="text-emerald-600">Free</span>
                  ) : plan.cost ? (
                    `$${plan.cost.toFixed(2)}`
                  ) : (
                    "Not specified"
                  )}
                </p>
              </div>
            </div>

            {/* Location Section */}
            <div className="px-6 py-5 border-t border-gray-100">
              <div className="flex items-start">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mr-4 flex-shrink-0">
                  <MapPin className="h-6 w-6 text-slate-700" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 font-medium">Location</p>
                  <p className="font-medium text-gray-800">{plan.location}</p>

                  {hasValidCoordinates && (
                    <div className="mt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50"
                        onClick={() =>
                          window.open(
                            `https://www.google.com/maps/search/?api=1&query=${plan.latitude},${plan.longitude}`,
                            "_blank",
                          )
                        }
                      >
                        <ExternalLink className="h-3 w-3 mr-1" />
                        Directions
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Map Display */}
            {hasValidCoordinates && (
              <div className="border-t border-gray-100">
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wide px-6 py-3 flex items-center justify-between bg-gray-50 border-b border-gray-100">
                  <span className="flex items-center">
                    <MapPin className="h-3 w-3 mr-2 text-gray-400" />
                    Location Map
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${plan.latitude},${plan.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-600 hover:underline flex items-center"
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    View on Google Maps
                  </a>
                </div>
                <div className="h-[300px] w-full relative">
                  {showMap ? (
                    <MapDisplay latitude={plan.latitude} longitude={plan.longitude} address={plan.location} />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gray-50">
                      <div className="animate-pulse flex flex-col items-center">
                        <MapPin className="h-8 w-8 text-slate-200 mb-2" />
                        <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-32"></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Attendance Information */}
            <div className="px-6 py-5 border-t border-gray-100">
              <div className="flex items-start">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mr-4 flex-shrink-0">
                  <Users className="h-6 w-6 text-slate-700" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 font-medium">Attendance</p>
                  <div className="font-medium text-gray-800">
                    {isLoadingParticipants ? (
                      <span className="flex items-center">
                        <Loader className="h-3 w-3 animate-spin mr-2" />
                        Loading...
                      </span>
                    ) : (
                      <>
                        {totalParticipants} {totalParticipants === 1 ? "person" : "people"} attending
                        {maxParticipants > 0 && ` (${availableSpots} spots left)`}
                      </>
                    )}
                  </div>

                  {/* Capacity Progress Bar */}
                  {maxParticipants > 0 && (
                    <div className="mt-3">
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            isEventFull
                              ? "bg-red-500"
                              : availableSpots && availableSpots <= 3
                                ? "bg-amber-500"
                                : "bg-slate-600"
                          }`}
                          style={{
                            width: `${Math.min((totalParticipants / maxParticipants) * 100, 100)}%`,
                          }}
                        ></div>
                      </div>

                      <div className="mt-2">
                        {isEventFull ? (
                          <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0">Event Full</Badge>
                        ) : availableSpots && availableSpots <= 3 ? (
                          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">
                            Only {availableSpots} {availableSpots === 1 ? "spot" : "spots"} left
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">
                            Spots Available
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            {plan.description && (
              <div className="px-6 py-5 border-t border-gray-100">
                <h3 className="text-sm font-semibold mb-3 flex items-center text-gray-800">
                  <Info className="h-4 w-4 mr-2 text-slate-600" />
                  Description
                </h3>
                <div className="bg-gray-50 rounded-lg p-4 whitespace-pre-line text-gray-700">{plan.description}</div>
              </div>
            )}

            {/* Join Request Form */}
            {!isHost &&
              currentUserId !== plan.user_id &&
              !isEventFull &&
              requestStatus !== "participant" &&
              requestStatus !== "accepted" &&
              requestStatus !== "pending" && (
                <div className="px-6 py-5 border-t border-gray-100">
                  <h3 className="text-sm font-semibold mb-4 flex items-center text-gray-800">
                    <UserPlus className="h-4 w-4 mr-2 text-slate-600" />
                    Request to Join
                  </h3>

                  {!isAuthenticated ? (
                    <div className="p-4 bg-sky-50 text-sky-700 rounded-lg border border-sky-100">
                      <p className="font-medium">Please sign in to request to join this plan.</p>
                      <p className="text-sm mt-1">You'll need an account to join events and communicate with hosts.</p>
                      <Button
                        className="w-full mt-4 bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium"
                        onClick={() => {
                          onClose()
                          // Directly trigger the sign-in dialog the same way the header does
                          document.dispatchEvent(new CustomEvent("open-signin-dialog"))
                        }}
                      >
                        Sign in to Join
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleJoinSubmit} className="space-y-4">
                      <div>
                        <label htmlFor="join-message" className="block text-sm font-medium text-gray-700 mb-1">
                          Message to Host (Optional)
                        </label>
                        <Textarea
                          id="join-message"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder={`Hi ${plan.user_name || "there"}, I'd like to join your plan...`}
                          className="min-h-[120px] border-gray-200 focus:border-slate-600 focus:ring-slate-600 rounded-lg"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Introduce yourself and explain why you'd like to join this event.
                        </p>
                      </div>

                      {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
                      {success && (
                        <Alert className="bg-green-50 text-green-700 border-green-100 rounded-lg">
                          <CheckCircle2 className="h-4 w-4" />
                          <AlertDescription>Join request sent successfully!</AlertDescription>
                        </Alert>
                      )}

                      <Button
                        type="submit"
                        className="w-full bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium py-5 shadow-sm"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <span className="flex items-center justify-center">
                            <Loader className="h-4 w-4 mr-2 animate-spin" />
                            Sending Request...
                          </span>
                        ) : (
                          <>
                            <UserPlus className="h-4 w-4 mr-2" />
                            Send Join Request
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </div>
              )}

            {/* Status Messages */}
            {!isHost && currentUserId !== plan.user_id && (
              <div className="px-6 py-5 border-t border-gray-100">
                {requestStatus === "participant" || requestStatus === "accepted" ? (
                  <Alert className="bg-green-50 text-green-700 border-green-100 rounded-lg shadow-sm">
                    <CheckCircle2 className="h-5 w-5" />
                    <AlertDescription className="font-medium">
                      You're already a participant in this event!
                    </AlertDescription>
                  </Alert>
                ) : requestStatus === "pending" ? (
                  <Alert className="bg-amber-50 text-amber-700 border-amber-100 rounded-lg shadow-sm">
                    <AlertDescription>
                      <p className="font-medium">Your request is pending approval</p>
                      <p className="text-sm mt-1">The host will review your request and respond soon.</p>
                    </AlertDescription>
                  </Alert>
                ) : requestStatus === "rejected" ? (
                  <Alert className="bg-red-50 text-red-600 border-red-100 rounded-lg shadow-sm">
                    <AlertDescription>
                      <p className="font-medium">Your previous request was declined</p>
                      <p className="text-sm mt-1">You can try requesting again with a new message.</p>
                    </AlertDescription>
                  </Alert>
                ) : requestStatus === "withdrawn" ? (
                  <Alert className="bg-sky-50 text-sky-600 border-sky-100 rounded-lg shadow-sm">
                    <AlertDescription>
                      <p className="font-medium">You've withdrawn from this event</p>
                      <p className="text-sm mt-1">You can request to join again if you'd like to participate.</p>
                    </AlertDescription>
                  </Alert>
                ) : isEventFull ? (
                  <Alert className="bg-red-50 text-red-600 border-red-100 rounded-lg shadow-sm">
                    <AlertDescription>
                      <p className="font-medium">This event is full</p>
                      <p className="text-sm mt-1">
                        All {maxParticipants} spots have been filled. Check back later in case spots open up.
                      </p>
                    </AlertDescription>
                  </Alert>
                ) : isHost ? (
                  <Alert className="bg-sky-50 text-sky-600 border-sky-100 rounded-lg shadow-sm">
                    <AlertDescription>You are the host of this event. You cannot join your own event.</AlertDescription>
                  </Alert>
                ) : null}
              </div>
            )}
          </TabsContent>

          <TabsContent value="profile" className="p-6 focus-visible:outline-none focus-visible:ring-0">
            <div className="space-y-6">
              <div className="flex items-center gap-4 bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-800 text-2xl font-bold overflow-hidden border-2 border-slate-200 shadow-md">
                    {creatorProfile?.profile_picture ? (
                      <img
                        src={creatorProfile.profile_picture || "/placeholder.svg"}
                        alt={creatorProfile.name}
                        className="h-full w-full object-cover rounded-full"
                      />
                    ) : (
                      getInitials(plan.user_name || "User")
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-2xl font-bold">{plan.user_name || "Anonymous"}</h3>
                  <p className="text-gray-500 text-sm">
                    {creatorProfile?.username ? `@${creatorProfile.username}` : "No username"}
                  </p>
                </div>
              </div>

              {creatorProfile?.bio && (
                <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3 flex items-center">
                    <Info className="h-4 w-4 mr-2 text-slate-600" />
                    About
                  </h4>
                  <p className="text-gray-700">{creatorProfile.bio}</p>
                </div>
              )}

              {/* Follow stats */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-white px-4 py-3 rounded-lg shadow-sm border border-gray-200">
                  <Users className="h-4 w-4 text-slate-600" />
                  <span className="text-sm text-gray-600">
                    <span className="font-medium">{followCounts.followers}</span> followers
                  </span>
                </div>
              </div>

              {/* Follow button - only show if authenticated and not the host */}
              {!isHost && currentUserId !== plan.user_id && (
                <div className="mt-4">
                  {!isAuthenticated ? (
                    <Button
                      onClick={() => {
                        onClose()
                        document.dispatchEvent(new CustomEvent("open-signin-dialog"))
                      }}
                      className="w-full bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium shadow-sm"
                    >
                      <UserPlus2 className="h-4 w-4 mr-2" />
                      Sign in to follow
                    </Button>
                  ) : (
                    <Button
                      onClick={handleFollowToggle}
                      disabled={followLoading}
                      className={`w-full shadow-sm ${
                        isFollowing
                          ? "bg-white border border-red-300 text-red-700 hover:bg-red-50"
                          : "bg-slate-800 hover:bg-slate-900 text-white"
                      }`}
                    >
                      {followLoading ? (
                        <span className="flex items-center">
                          <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2"></div>
                          Loading...
                        </span>
                      ) : isFollowing ? (
                        <>
                          <UserMinus2 className="h-4 w-4 mr-2" />
                          Unfollow
                        </>
                      ) : (
                        <>
                          <UserPlus2 className="h-4 w-4 mr-2" />
                          Follow
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}

              {/* Follow error message */}
              {followError && (
                <Alert className="mt-2 bg-red-50 text-red-700 border-red-100 shadow-sm">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{followError}</AlertDescription>
                </Alert>
              )}

              <div className="pt-4 border-t border-gray-200 mt-6">
                <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3 flex items-center">
                  <MessageCircle className="h-4 w-4 mr-2 text-slate-600" />
                  Contact Options
                </h4>

                <div className="flex flex-col gap-3">
                  {!isHost && currentUserId !== plan.user_id && (
                    <Button
                      className="w-full bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium shadow-sm"
                      onClick={handleContactSubmit}
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Message {plan.user_name?.split(" ")[0] || "Host"}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  )}

                  {isHost && (
                    <Alert className="bg-sky-50 text-sky-600 border-sky-100 rounded-lg shadow-sm">
                      <AlertDescription>You are the host of this event.</AlertDescription>
                    </Alert>
                  )}

                  {creatorProfile?.email && !isHost && currentUserId !== plan.user_id && (
                    <Button
                      className="w-full bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-sm"
                      onClick={() => (window.location.href = `mailto:${creatorProfile.email}`)}
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email {plan.user_name?.split(" ")[0] || "Host"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </>
  )

  // Use Dialog or a div based on isStatic prop
  if (isStatic) {
    return (
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
        {/* Same content as the Dialog */}
        {dialogContent}
      </div>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto bg-white p-0 rounded-xl border-0 shadow-2xl z-[9999]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 p-6">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-t-slate-600 border-slate-200 animate-spin"></div>
              <div className="absolute inset-3 rounded-full bg-slate-600 animate-pulse"></div>
            </div>
            <p className="text-slate-800 font-medium text-center mt-6">Loading plan details...</p>
            <p className="text-gray-500 text-sm text-center mt-2">This will just take a moment</p>
          </div>
        ) : (
          dialogContent
        )}
      </DialogContent>
    </Dialog>
  )
}
