"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { supabaseClient } from "@/lib/supabase"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CalendarIcon,
  UserPlus,
  Clock,
  AlertCircle,
  User,
  Plus,
  MapPin,
  Edit,
  Users,
  X,
  UserMinus,
  MessageCircle,
  RefreshCw,
  Mail,
  Clock3,
  Globe,
  Lock,
} from "lucide-react"
import EventRequests from "@/components/inbox/event-requests"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getUserParticipations, getUserRequests, withdrawFromEvent } from "@/actions/event-actions"
import {
  format,
  isSameDay,
  parseISO,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addDays,
  subDays,
  isToday,
  isFuture,
} from "date-fns"
import Link from "next/link"
import PlanFormDialog from "@/components/plan-form-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import EditPlanDialog from "@/components/edit-plan-dialog"
import CancelPlanDialog from "@/components/cancel-plan-dialog"
import EventManagement from "@/components/event-management"
import { findOrCreateConversation } from "@/actions/chat-actions"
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
import { cn } from "@/lib/utils"
import PersistentLayout from "@/components/persistent-layout"

// Helper function to normalize categories
const normalizeCategory = (category: string | null): string => {
  if (!category) return "Uncategorized"

  // Convert to lowercase for comparison
  const lowerCategory = category.toLowerCase()

  // Handle specific cases
  if (lowerCategory === "sport" || lowerCategory === "sports") {
    return "Sports"
  }
  if (lowerCategory === "food" || lowerCategory === "dining") {
    return "Food & Dining"
  }
  if (lowerCategory === "music" || lowerCategory === "concert") {
    return "Music"
  }

  // Default case: capitalize first letter
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase()
}

export default function Dashboard() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [myPlans, setMyPlans] = useState<any[]>([])
  const [participations, setParticipations] = useState<any[]>([])
  const [incomingRequests, setIncomingRequests] = useState<any[]>([])
  const [outgoingRequests, setOutgoingRequests] = useState<any[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all")

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [planToEdit, setPlanToEdit] = useState<any>(null)

  // Cancel dialog state
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [planToCancel, setPlanToCancel] = useState<any>(null)

  // Participants dialog state
  const [participantsDialogState, setParticipantsDialogState] = useState({
    isOpen: false,
    planId: null as string | null,
  })

  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false)
  const [participationToWithdraw, setParticipationToWithdraw] = useState<any>(null)
  const [isWithdrawing, setIsWithdrawing] = useState(false)

  const router = useRouter()
  const supabase = supabaseClient!

  // Fetch user data and all events
  useEffect(() => {
    const checkAuth = async () => {
      try {
        setLoading(true)

        // Get session using Supabase
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("Error getting session:", sessionError)
          setError(sessionError.message)
          setSession(null)
          return
        }

        if (!sessionData.session) {
          // Not logged in
          setSession(null)
          setLoading(false)
          return
        }

        const userId = sessionData.session.user.id
        setSession(sessionData.session)

        // Fetch user profile data
        const { data: userData, error: userError } = await supabase.from("users").select("*").eq("id", userId).single()

        if (userError) {
          console.error("Error fetching user data:", userError)
        } else if (userData) {
          setUserProfile(userData)
        }

        // Fetch all data in parallel
        await Promise.all([
          fetchMyPlans(userId),
          fetchParticipations(userId),
          fetchRequests(userId),
          fetchUnreadCounts(userId),
        ])
      } catch (e) {
        console.error("Error in client auth check:", e)
        setError(e instanceof Error ? e.message : "Unknown error")
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [supabase])

  // Fetch unread messages and notifications
  const fetchUnreadCounts = async (userId: string) => {
    try {
      // Get unread messages count
      const { count: messagesCount } = await supabase
        .from("chat_messages")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", userId)
        .eq("read", false)

      setUnreadMessages(messagesCount || 0)

      // Get unread notifications count
      const { count: notificationsCount } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false)

      setUnreadNotifications(notificationsCount || 0)
    } catch (error) {
      console.error("Error fetching unread counts:", error)
    }
  }

  // Fetch plans created by the user
  const fetchMyPlans = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("plans")
        .select("*")
        .eq("user_id", userId)
        .is("canceled_at", null) // Filter out canceled plans
        .order("time", { ascending: true })

      if (error) throw error

      // Normalize categories
      const normalizedData = data?.map((plan) => {
        return {
          ...plan,
          category: normalizeCategory(plan.category),
        }
      })

      setMyPlans(normalizedData || [])
    } catch (error) {
      console.error("Error fetching plans:", error)
    }
  }

  // Fetch events the user is participating in
  const fetchParticipations = async (userId: string) => {
    try {
      const participationsData = await getUserParticipations(userId)

      // Normalize categories in participations
      const normalizedParticipations = participationsData.map((p) => ({
        ...p,
        plans: {
          ...p.plans,
          category: normalizeCategory(p.plans.category),
        },
      }))

      setParticipations(normalizedParticipations || [])
    } catch (error) {
      console.error("Error fetching participations:", error)
    }
  }

  // Fetch all requests (incoming and outgoing)
  const fetchRequests = async (userId: string) => {
    try {
      // Fetch outgoing requests (requests made by the user)
      const outgoingRequestsData = await getUserRequests(userId)

      // Normalize categories in outgoing requests
      const normalizedOutgoingRequests = outgoingRequestsData?.map((r) => ({
        ...r,
        plans: {
          ...r.plans,
          category: normalizeCategory(r.plans.category),
        },
      }))

      setOutgoingRequests(normalizedOutgoingRequests || [])

      // Fetch incoming requests (requests to join the user's plans)
      const { data: plans } = await supabase.from("plans").select("id").eq("user_id", userId)

      if (plans && plans.length > 0) {
        const planIds = plans.map((plan) => plan.id)

        const { data: incomingRequestsData, error } = await supabase
          .from("event_requests")
          .select("*, users(*), plans(*)")
          .in("plan_id", planIds)
          .eq("status", "pending")
          .order("created_at", { ascending: false })

        if (error) throw error

        // Normalize categories in incoming requests
        const normalizedIncomingRequests = incomingRequestsData?.map((r) => ({
          ...r,
          plans: {
            ...r.plans,
            category: normalizeCategory(r.plans.category),
          },
        }))

        setIncomingRequests(normalizedIncomingRequests || [])
      }
    } catch (error) {
      console.error("Error fetching requests:", error)
    }
  }

  // Refresh all data - memoized to prevent recreation on every render
  const refreshData = useCallback(async () => {
    if (!session?.user?.id) return

    setIsRefreshing(true)
    try {
      await Promise.all([
        fetchMyPlans(session.user.id),
        fetchParticipations(session.user.id),
        fetchRequests(session.user.id),
        fetchUnreadCounts(session.user.id),
      ])
    } catch (error) {
      console.error("Error refreshing data:", error)
    } finally {
      setIsRefreshing(false)
    }
  }, [session?.user?.id])

  // Combine all events for calendar highlighting
  const allEvents = useMemo(() => {
    const events = [
      ...myPlans.map((plan) => ({ ...plan, type: "myPlan" })),
      ...participations.map((p) => ({ ...p.plans, type: "participation" })),
    ]
    return events
  }, [myPlans, participations])

  // Get events for the selected date
  const eventsForSelectedDate = useMemo(() => {
    if (!selectedDate) return []

    return allEvents.filter((event) => {
      try {
        const eventDate = parseISO(event.time)
        return isSameDay(eventDate, selectedDate)
      } catch {
        return false
      }
    })
  }, [selectedDate, allEvents])

  // Calculate calendar day highlighting
  const calendarHighlights = useMemo(() => {
    const highlights: Record<string, { myPlan?: boolean; participation?: boolean }> = {}

    allEvents.forEach((event) => {
      try {
        const eventDate = parseISO(event.time)
        const dateKey = format(eventDate, "yyyy-MM-dd")

        if (!highlights[dateKey]) {
          highlights[dateKey] = {}
        }

        if (event.type === "myPlan") {
          highlights[dateKey].myPlan = true
        } else if (event.type === "participation") {
          highlights[dateKey].participation = true
        }
      } catch (e) {
        console.error("Error parsing date:", e)
      }
    })

    return highlights
  }, [allEvents])

  // Format date for display
  const formatEventDate = useCallback((dateString: string) => {
    try {
      const date = parseISO(dateString)
      return format(date, "EEE, MMM d • h:mm a")
    } catch {
      return "Invalid date"
    }
  }, [])

  // Handle opening the edit dialog
  const handleEditPlan = useCallback((plan: any) => {
    setPlanToEdit(plan)
    setEditDialogOpen(true)
  }, [])

  // Handle opening the cancel dialog
  const handleCancelPlan = useCallback((plan: any) => {
    setPlanToCancel(plan)
    setCancelDialogOpen(true)
  }, [])

  // Handle plan update
  const handlePlanUpdated = useCallback(
    (updatedPlan: any) => {
      // Update the plan in the state
      setMyPlans((prevPlans) => prevPlans.map((p) => (p.id === updatedPlan.id ? { ...p, ...updatedPlan } : p)))

      // Refresh data after a short delay
      setTimeout(() => {
        refreshData()
      }, 300)
    },
    [refreshData],
  )

  // Handle plan cancellation
  const handlePlanCanceled = useCallback(() => {
    // Refresh data after a short delay
    setTimeout(() => {
      refreshData()
    }, 300)
  }, [refreshData])

  // Handle opening the participants dialog
  const handleShowParticipants = useCallback((planId: string) => {
    setParticipantsDialogState({
      isOpen: true,
      planId,
    })
  }, [])

  // Handle closing the participants dialog
  const handleCloseParticipantsDialog = useCallback(() => {
    setParticipantsDialogState({
      isOpen: false,
      planId: null,
    })
  }, [])

  // Handle withdrawing from an event
  const handleWithdrawFromEvent = async () => {
    if (!participationToWithdraw || !session?.user?.id) return

    setIsWithdrawing(true)
    try {
      await withdrawFromEvent(participationToWithdraw.id, session.user.id)

      // Update the local state
      setParticipations((prev) => prev.filter((p) => p.id !== participationToWithdraw.id))

      setWithdrawDialogOpen(false)
      setParticipationToWithdraw(null)

      // Refresh data after a short delay to ensure server state is updated
      setTimeout(() => {
        refreshData()
      }, 500)
    } catch (error) {
      console.error("Error withdrawing from event:", error)
      setError(error instanceof Error ? error.message : "Failed to withdraw from event")
    } finally {
      setIsWithdrawing(false)
    }
  }

  // Handle messaging the host
  const handleMessageHost = async (hostId: string, hostName: string) => {
    if (!session?.user?.id) return

    try {
      // Find or create conversation with the host
      const result = await findOrCreateConversation(session.user.id, hostId)

      if (result.error) {
        throw new Error(result.error)
      }

      if (result.conversationId) {
        // Navigate to the specific conversation
        router.push(`/inbox/${result.conversationId}`)
      } else {
        throw new Error("Failed to find or create conversation")
      }
    } catch (error) {
      console.error("Error creating conversation:", error)
      setError(error instanceof Error ? error.message : "Failed to create conversation")
    }
  }

  // Generate calendar days for the current month
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const startDate = subDays(monthStart, getDay(monthStart))
    const endDate = addDays(monthEnd, 6 - getDay(monthEnd))

    return eachDayOfInterval({ start: startDate, end: endDate })
  }, [currentMonth])

  // Handle date selection
  const handleDateClick = (date: Date) => {
    setSelectedDate(date)
  }

  // Handle month navigation
  const handlePrevMonth = () => {
    setCurrentMonth((prevMonth) => new Date(prevMonth.getFullYear(), prevMonth.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth((prevMonth) => new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 1))
  }

  // Get approval status badge for a plan
  const getApprovalStatusBadge = (plan: any) => {
    if (plan.needs_approval === true && plan.approved !== true && !plan.rejected) {
      return (
        <Badge className="bg-primary-100 text-primary-700 hover:bg-primary-200 text-xs ml-2 flex items-center gap-1">
          <Clock3 className="h-3 w-3" />
          <span>Pending Approval</span>
        </Badge>
      )
    } else if (plan.rejected) {
      return (
        <Badge className="bg-red-100 text-red-700 hover:bg-red-200 text-xs ml-2 flex items-center gap-1">
          <X className="h-3 w-3" />
          <span>Rejected</span>
        </Badge>
      )
    } else if (plan.approved) {
      return (
        <Badge className="bg-green-100 text-green-700 hover:bg-green-200 text-xs ml-2 flex items-center gap-1">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3 w-3"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
          <span>Approved</span>
        </Badge>
      )
    }
    return null
  }

  // Filter plans based on visibility
  const filteredMyPlans = useMemo(() => {
    if (visibilityFilter === "all") {
      return myPlans
    } else if (visibilityFilter === "public") {
      return myPlans.filter((plan) => plan.visibility === "public" || !plan.visibility)
    } else {
      return myPlans.filter((plan) => plan.visibility === "private")
    }
  }, [myPlans, visibilityFilter])

  // Count plans by visibility
  const publicPlansCount = myPlans.filter((p) => p.visibility === "public" || !p.visibility).length
  const privatePlansCount = myPlans.filter((p) => p.visibility === "private").length

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-primary-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  // If not logged in, show a sign-in message
  if (!session) {
    return (
      <div className="flex flex-col items-center">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-3">
            <CalendarIcon className="h-10 w-10 text-primary-700" />
          </div>
          <h1 className="text-3xl font-bold mb-2 text-primary-800">Dashboard</h1>
          <p className="text-primary-600 mb-6">Please sign in to view your dashboard</p>
          <Link
            href="/?signin=true"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-white hover:bg-primary-dark h-10 px-4 py-2"
          >
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <PersistentLayout
      userId={session?.user?.id || ""}
      userName={userProfile?.name || session?.user?.user_metadata?.name || "User"}
      userAvatar={userProfile?.profile_picture || session?.user?.user_metadata?.avatar_url}
      userUsername={userProfile?.username || session?.user?.user_metadata?.username}
    >
      <div className="dashboard-wrapper container mx-auto px-4 sm:px-6 pt-16 md:pt-8 py-8 pb-28 md:pb-8 safe-area-bottom overflow-x-hidden">
        <div className="flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-primary-800">My Dashboard</h1>
              <p className="text-sm text-primary-500">Manage all your plans and events</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={refreshData}
                disabled={isRefreshing}
                className="border border-primary-200 text-primary-700 hover:bg-primary-100 hover:text-primary-900"
                size="sm"
              >
                <RefreshCw className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")} />
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </Button>
              <PlanFormDialog buttonSize="sm" />
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Calendar and Daily View Column */}
            <div className="lg:col-span-1 space-y-4 sm:space-y-6">
              <Card className="border-none shadow-sm overflow-hidden rounded-xl">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-lg flex items-center gap-2 text-primary-800">
                    <CalendarIcon className="h-4 w-4 text-primary-600" />
                    <span>Calendar</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="calendar-wrapper">
                    <div className="flex justify-between items-center mb-2">
                      <button
                        onClick={handlePrevMonth}
                        className="text-primary-500 hover:text-primary-800 h-7 w-7 flex items-center justify-center rounded-full hover:bg-primary-100"
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 15 15"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                        >
                          <path
                            d="M8.84182 3.13514C9.04327 3.32401 9.05348 3.64042 8.86462 3.84188L5.43521 7.49991L8.86462 11.1579C9.05348 11.3594 9.04327 11.6758 8.84182 11.8647C8.64036 12.0535 8.32394 12.0433 8.13508 11.8419L4.38508 7.84188C4.20477 7.64955 4.20477 7.35027 4.38508 7.15794L8.13508 3.15794C8.32394 2.95648 8.64036 2.94628 8.84182 3.13514Z"
                            fill="currentColor"
                            fillRule="evenodd"
                            clipRule="evenodd"
                          ></path>
                        </svg>
                      </button>
                      <h3 className="text-sm font-medium text-primary-700">{format(currentMonth, "MMMM yyyy")}</h3>
                      <button
                        onClick={handleNextMonth}
                        className="text-primary-500 hover:text-primary-800 h-7 w-7 flex items-center justify-center rounded-full hover:bg-primary-100"
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 15 15"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                        >
                          <path
                            d="M6.1584 3.13514C6.35985 2.94628 6.67627 2.95648 6.86514 3.15794L10.6151 7.15794C10.7954 7.35027 10.7954 7.64955 10.6151 7.84188L6.86514 11.8419C6.67627 12.0433 6.35985 12.0535 6.1584 11.8647C5.95694 11.6758 5.94673 11.3594 6.1356 11.1579L9.565 7.49991L6.1356 3.84188C5.94673 3.64042 5.95694 3.32401 6.1584 3.13514Z"
                            fill="currentColor"
                            fillRule="evenodd"
                            clipRule="evenodd"
                          ></path>
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-7 text-center mb-1">
                      {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                        <div key={day} className="text-xs text-primary-500 font-medium">
                          {day}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {calendarDays.map((day, index) => {
                        const dateKey = format(day, "yyyy-MM-dd")
                        const isCurrentMonth = day.getMonth() === currentMonth.getMonth()
                        const isToday = isSameDay(day, new Date())
                        const isSelected = isSameDay(day, selectedDate)
                        const hasEvents = calendarHighlights[dateKey]

                        return (
                          <button
                            key={index}
                            onClick={() => handleDateClick(day)}
                            className={cn(
                              "text-xs py-2 relative",
                              !isCurrentMonth && "text-primary-300",
                              isSelected && "font-medium",
                              isToday && !isSelected && "font-medium text-primary-600",
                            )}
                          >
                            <div
                              className={cn(
                                "w-7 h-7 flex items-center justify-center mx-auto rounded-full",
                                isSelected && "bg-primary-700 text-white",
                                isToday && !isSelected && "border border-primary-500",
                              )}
                            >
                              {day.getDate()}
                            </div>
                            {hasEvents && (
                              <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-1">
                                {hasEvents.myPlan && <div className="h-1 w-1 bg-primary-700 rounded-full" />}
                                {hasEvents.participation && <div className="h-1 w-1 bg-primary-500 rounded-full" />}
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex gap-4 mt-3 justify-center text-xs">
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 bg-primary-700 rounded-full"></div>
                      <span className="text-primary-600">My Plans</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 bg-primary-500 rounded-full"></div>
                      <span className="text-primary-600">Participating</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {selectedDate && (
                <Card className="border-none shadow-sm overflow-hidden rounded-xl">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-lg flex items-center gap-2 text-primary-800">
                      <Clock className="h-4 w-4 text-primary-600" />
                      <span>{format(selectedDate, "MMMM d, yyyy")}</span>
                    </CardTitle>
                    <CardDescription className="text-xs text-primary-500">
                      {eventsForSelectedDate.length === 0
                        ? "No events scheduled"
                        : `${eventsForSelectedDate.length} event${eventsForSelectedDate.length > 1 ? "s" : ""}`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    {eventsForSelectedDate.length === 0 ? (
                      <div className="text-center py-6 text-primary-400">
                        <CalendarIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No events scheduled</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {eventsForSelectedDate.map((event) => (
                          <div key={event.id} className="p-3 bg-white rounded-lg border border-primary-200 shadow-sm">
                            <div className="flex justify-between items-start">
                              <h4 className="font-medium text-primary-800 truncate max-w-[200px]">{event.title}</h4>
                              <Badge
                                className={cn(
                                  "text-xs font-medium",
                                  event.type === "myPlan"
                                    ? "bg-primary-100 text-primary-700 hover:bg-primary-200"
                                    : "bg-primary-200 text-primary-700 hover:bg-primary-300",
                                )}
                                variant="secondary"
                              >
                                {event.type === "myPlan" ? "Your Plan" : "Participating"}
                              </Badge>
                            </div>
                            <div className="text-xs text-primary-500 mt-1">{formatEventDate(event.time)}</div>
                            <div className="break-words text-sm text-primary-600 mt-0.5 truncate max-w-[250px]">
                              {event.location}
                            </div>
                            {event.type === "myPlan" && getApprovalStatusBadge(event)}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Incoming Requests Summary */}
              {incomingRequests.length > 0 && (
                <Card className="border-none shadow-sm overflow-hidden rounded-xl">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-lg flex items-center gap-2 text-primary-800">
                      <UserPlus className="h-4 w-4 text-primary-600" />
                      <span>Pending Requests</span>
                      <Badge className="ml-1 bg-amber-100 text-amber-700 hover:bg-amber-200 text-xs">
                        {incomingRequests.length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="space-y-2">
                      {incomingRequests.slice(0, 3).map((request) => (
                        <div
                          key={request.id}
                          className="flex items-center gap-2 p-3 bg-white rounded-lg border border-primary-200 shadow-sm"
                        >
                          <div className="h-7 w-7 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 text-xs font-medium">
                            {request.users?.name?.charAt(0) || "U"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-primary-800 truncate">
                              {request.users?.name || "User"} wants to join
                            </p>
                            <p className="text-xs text-primary-500 truncate">{request.plans?.title}</p>
                          </div>
                        </div>
                      ))}

                      {incomingRequests.length > 3 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-primary-700 hover:bg-primary-100 hover:text-primary-900 text-xs"
                          onClick={() => {
                            const tabsList = document.querySelector('[role="tablist"]')
                            if (tabsList) {
                              const incomingTab = tabsList.querySelector('[value="incoming"]')
                              if (incomingTab) {
                                ;(incomingTab as HTMLElement).click()
                              }
                            }
                          }}
                        >
                          View all {incomingRequests.length} requests
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Events Tabs Column */}
            <div className="lg:col-span-2">
              <div className="overflow-x-auto tabs-container">
                <Tabs defaultValue="my-plans" className="w-full">
                  <TabsList className="grid grid-cols-4 mb-4 bg-primary-50 border border-primary-100 rounded-lg p-1 overflow-x-auto min-w-full text-xs sm:text-sm">
                    <TabsTrigger
                      value="my-plans"
                      className="data-[state=active]:bg-primary-700 data-[state=active]:text-white rounded-md px-1 sm:px-3 whitespace-nowrap"
                    >
                      My Plans
                      {myPlans.length > 0 && (
                        <Badge className="ml-1 bg-primary-200 text-primary-700 text-xs">
                          {
                            myPlans.filter((plan) => {
                              try {
                                const planDate = parseISO(plan.time)
                                return isToday(planDate) || isFuture(planDate)
                              } catch (e) {
                                return true
                              }
                            }).length
                          }
                        </Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value="participating"
                      className="data-[state=active]:bg-primary-700 data-[state=active]:text-white rounded-md px-1 sm:px-3 whitespace-nowrap"
                    >
                      Participating
                      {participations.length > 0 && (
                        <Badge className="ml-1 bg-primary-100 text-primary-700 text-xs">{participations.length}</Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value="requests"
                      className="data-[state=active]:bg-primary-700 data-[state=active]:text-white rounded-md px-1 sm:px-3 whitespace-nowrap"
                    >
                      My Requests
                      {outgoingRequests.length > 0 && (
                        <Badge className="ml-1 bg-primary-200 text-primary-700 text-xs">
                          {outgoingRequests.length}
                        </Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value="incoming"
                      className="data-[state=active]:bg-primary-700 data-[state=active]:text-white rounded-md px-1 sm:px-3 whitespace-nowrap"
                    >
                      Incoming
                      {incomingRequests.length > 0 && (
                        <Badge className="ml-1 bg-amber-100 text-amber-700 text-xs">{incomingRequests.length}</Badge>
                      )}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="my-plans" className="mt-0 pb-16 sm:pb-0">
                    {/* Visibility filter for My Plans */}
                    <div className="mb-4 overflow-x-auto">
                      <Tabs defaultValue="all" className="w-full">
                        <TabsList className="bg-primary-50 border border-primary-200 p-1 rounded-full">
                          <TabsTrigger
                            value="all"
                            className="rounded-full data-[state=active]:bg-primary-100 data-[state=active]:text-primary-800 px-1 sm:px-3 whitespace-nowrap"
                            onClick={() => setVisibilityFilter("all")}
                          >
                            All Plans ({myPlans.length})
                          </TabsTrigger>
                          <TabsTrigger
                            value="public"
                            className="rounded-full data-[state=active]:bg-primary-100 data-[state=active]:text-primary-800 px-1 sm:px-3 whitespace-nowrap"
                            onClick={() => setVisibilityFilter("public")}
                          >
                            <Globe className="h-3.5 w-3.5 mr-1.5" />
                            Public ({publicPlansCount})
                          </TabsTrigger>
                          <TabsTrigger
                            value="private"
                            className="rounded-full data-[state=active]:bg-primary-100 data-[state=active]:text-primary-800 px-1 sm:px-3 whitespace-nowrap"
                            onClick={() => setVisibilityFilter("private")}
                          >
                            <Lock className="h-3.5 w-3.5 mr-1.5" />
                            Private ({privatePlansCount})
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>

                    {myPlans.length === 0 ? (
                      <Card className="text-center py-8 border-none shadow-sm rounded-xl">
                        <CardContent>
                          <Plus className="h-10 w-10 mx-auto text-primary-200 mb-3" />
                          <h3 className="text-lg font-semibold text-primary-800 mb-2">No Plans Created Yet</h3>
                          <p className="text-primary-500 mb-4 max-w-md mx-auto text-sm">
                            You haven't created any plans yet. Create your first plan to share with others.
                          </p>
                          <PlanFormDialog />
                        </CardContent>
                      </Card>
                    ) : filteredMyPlans.length === 0 ? (
                      <Card className="text-center py-8 border-none shadow-sm rounded-xl">
                        <CardContent>
                          {visibilityFilter === "public" ? (
                            <>
                              <Globe className="h-10 w-10 mx-auto text-primary-200 mb-3" />
                              <h3 className="text-lg font-semibold text-primary-800 mb-2">No Public Plans</h3>
                              <p className="text-primary-500 mb-4 max-w-md mx-auto text-sm">
                                You haven't created any public plans yet.
                              </p>
                              <PlanFormDialog />
                            </>
                          ) : (
                            <>
                              <Lock className="h-10 w-10 mx-auto text-primary-200 mb-3" />
                              <h3 className="text-lg font-semibold text-primary-800 mb-2">No Private Plans</h3>
                              <p className="text-primary-500 mb-4 max-w-md mx-auto text-sm">
                                You haven't created any private plans yet.
                              </p>
                              <Button
                                onClick={() => document.querySelector('[data-private-plan-button="true"]')?.click()}
                                className="bg-primary-500 hover:bg-primary-600 text-white rounded-full flex items-center gap-1.5"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                Create Private Plan
                              </Button>
                            </>
                          )}
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-4">
                        {filteredMyPlans.map((plan) => (
                          <Card key={plan.id} className="border-none shadow-sm overflow-hidden rounded-xl">
                            <CardContent className="p-0">
                              <div className="p-4 border-l-4 border-primary-700">
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex items-center">
                                    <h3 className="text-base font-semibold text-primary-800 truncate max-w-[200px] sm:max-w-none">
                                      {plan.title}
                                    </h3>
                                    {getApprovalStatusBadge(plan)}
                                  </div>
                                  <div className="flex items-center gap-2 flex-shrink-0">
                                    <Badge
                                      variant="secondary"
                                      className="bg-primary-100 text-primary-700 hover:bg-primary-200 text-xs"
                                    >
                                      {plan.category || "Uncategorized"}
                                    </Badge>
                                    {plan.visibility === "private" ? (
                                      <Badge
                                        variant="outline"
                                        className="bg-purple-100 text-purple-700 border-purple-200 rounded-full flex items-center gap-1"
                                      >
                                        <Lock className="h-3 w-3" />
                                        Private
                                      </Badge>
                                    ) : (
                                      <Badge
                                        variant="outline"
                                        className="bg-blue-100 text-blue-700 border-blue-200 rounded-full flex items-center gap-1"
                                      >
                                        <Globe className="h-3 w-3" />
                                        Public
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
                                  <div className="flex items-center gap-1.5 text-xs text-primary-500">
                                    <CalendarIcon className="h-3.5 w-3.5 text-primary-400" />
                                    <span>{formatEventDate(plan.time)}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-xs text-primary-500">
                                    <MapPin className="h-3.5 w-3.5 text-primary-400" />
                                    <span className="break-words text-sm text-primary-600 truncate max-w-[200px] sm:max-w-none">
                                      {plan.location}
                                    </span>
                                  </div>
                                </div>

                                {plan.description && (
                                  <p className="text-xs text-primary-500 mb-3 line-clamp-2">{plan.description}</p>
                                )}

                                {/* Action buttons row */}
                                <div className="flex flex-wrap gap-2 mt-3 justify-end action-buttons">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-primary-700 border-primary-200 hover:bg-primary-100 text-xs h-8"
                                    onClick={() => handleEditPlan(plan)}
                                  >
                                    <Edit className="h-3.5 w-3.5 mr-1.5" />
                                    Edit
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-primary-700 border-primary-200 hover:bg-primary-100 text-xs h-8"
                                    onClick={() => handleShowParticipants(plan.id)}
                                  >
                                    <Users className="h-3.5 w-3.5 mr-1.5" />
                                    Participants
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-red-600 border-red-100 hover:bg-red-50 text-xs h-8"
                                    onClick={() => handleCancelPlan(plan)}
                                  >
                                    <X className="h-3.5 w-3.5 mr-1.5" />
                                    Cancel Plan
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="participating" className="mt-0 pb-16 sm:pb-0">
                    {participations.length === 0 ? (
                      <Card className="text-center py-8 border-none shadow-sm rounded-xl">
                        <CardContent>
                          <User className="h-10 w-10 mx-auto text-primary-200 mb-3" />
                          <h3 className="text-lg font-semibold text-primary-800 mb-2">
                            Not Participating in Any Events
                          </h3>
                          <p className="text-primary-500 mb-4 max-w-md mx-auto text-sm">
                            You're not participating in any events yet. Browse plans and request to join them.
                          </p>
                          <Button
                            className="bg-primary-700 hover:bg-primary-800 text-white"
                            onClick={() => router.push("/")}
                          >
                            Find Events
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-4">
                        {participations.map((participation) => (
                          <Card key={participation.id} className="border-none shadow-sm overflow-hidden rounded-xl">
                            <CardContent className="p-0">
                              <div className="p-4 border-l-4 border-primary-500">
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex items-center">
                                    <h3 className="text-base font-semibold text-primary-800 truncate max-w-[200px] sm:max-w-none">
                                      {participation.plans.title}
                                    </h3>
                                    {getApprovalStatusBadge(participation.plans)}
                                  </div>
                                  <Badge
                                    variant="secondary"
                                    className="bg-primary-100 text-primary-700 hover:bg-primary-200 text-xs"
                                  >
                                    {participation.plans.category || "Uncategorized"}
                                  </Badge>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
                                  <div className="flex items-center gap-1.5 text-xs text-primary-500">
                                    <CalendarIcon className="h-3.5 w-3.5 text-primary-500" />
                                    <span>{formatEventDate(participation.plans.time)}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-xs text-primary-500">
                                    <MapPin className="h-3.5 w-3.5 text-primary-500" />
                                    <span className="break-words text-sm text-primary-600 truncate max-w-[200px] sm:max-w-none">
                                      {participation.plans.location}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-primary-500 mt-1">
                                  <User className="h-3.5 w-3.5 text-primary-500" />
                                  <span>Hosted by {participation.plans.user_name}</span>
                                </div>

                                <div className="flex gap-2 mt-3 justify-end">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-primary-600 border-primary-100 hover:bg-primary-50 text-xs h-8"
                                    onClick={() => {
                                      // Find or create conversation with the host
                                      if (participation.plans.user_id) {
                                        handleMessageHost(
                                          participation.plans.user_id,
                                          participation.plans.user_name || "Host",
                                        )
                                      }
                                    }}
                                  >
                                    <MessageCircle className="h-3.5 w-3.5 mr-1.5" />
                                    Message Host
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-red-600 border-red-100 hover:bg-red-50 text-xs h-8"
                                    onClick={() => {
                                      setParticipationToWithdraw(participation)
                                      setWithdrawDialogOpen(true)
                                    }}
                                  >
                                    <UserMinus className="h-3.5 w-3.5 mr-1.5" />
                                    Withdraw
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="requests" className="mt-0 pb-16 sm:pb-0">
                    {outgoingRequests.length === 0 ? (
                      <Card className="text-center py-8 border-none shadow-sm rounded-xl">
                        <CardContent>
                          <Mail className="h-10 w-10 mx-auto text-primary-200 mb-3" />
                          <h3 className="text-lg font-semibold text-primary-800 mb-2">No Requests Sent</h3>
                          <p className="text-primary-500 mb-4 max-w-md mx-auto text-sm">
                            You haven't sent any requests to join events yet. Browse plans and request to join them.
                          </p>
                          <Button
                            className="bg-primary-700 hover:bg-primary-800 text-white"
                            onClick={() => router.push("/")}
                          >
                            Find Events
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-4">
                        {outgoingRequests.map((request) => (
                          <Card key={request.id} className="border-none shadow-sm overflow-hidden rounded-xl">
                            <CardContent className="p-0">
                              <div className="p-4 border-l-4 border-primary-400">
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex items-center">
                                    <h3 className="text-base font-semibold text-primary-800 truncate max-w-[200px] sm:max-w-none">
                                      {request.plans.title}
                                    </h3>
                                    {getApprovalStatusBadge(request.plans)}
                                  </div>
                                  <Badge
                                    className={cn(
                                      "text-xs",
                                      request.status === "pending"
                                        ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                                        : request.status === "accepted"
                                          ? "bg-primary-100 text-primary-700 hover:bg-primary-200"
                                          : "bg-primary-100 text-primary-700 hover:bg-primary-200",
                                    )}
                                    variant="secondary"
                                  >
                                    {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                                  </Badge>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
                                  <div className="flex items-center gap-1.5 text-xs text-primary-500">
                                    <CalendarIcon className="h-3.5 w-3.5 text-primary-400" />
                                    <span>{formatEventDate(request.plans.time)}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-xs text-primary-500">
                                    <MapPin className="h-3.5 w-3.5 text-primary-400" />
                                    <span className="break-words text-sm text-primary-600 truncate max-w-[200px] sm:max-w-none">
                                      {request.plans.location}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-primary-500 mt-1">
                                  <User className="h-3.5 w-3.5 text-primary-400" />
                                  <span>Hosted by {request.plans.user_name}</span>
                                </div>

                                {request.message && (
                                  <div className="mt-2 text-xs bg-primary-50 p-2 rounded-md border border-primary-100">
                                    <p className="text-primary-600">Your message: "{request.message}"</p>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="incoming" className="mt-0 pb-16 sm:pb-0">
                    {incomingRequests.length === 0 ? (
                      <Card className="text-center py-8 border-none shadow-sm rounded-xl">
                        <CardContent>
                          <UserPlus className="h-10 w-10 mx-auto text-primary-200 mb-3" />
                          <h3 className="text-lg font-semibold text-primary-800 mb-2">No Incoming Requests</h3>
                          <p className="text-primary-500 mb-4 max-w-md mx-auto text-sm">
                            You don't have any incoming requests to join your plans yet.
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-4">{session?.user?.id && <EventRequests userId={session.user.id} />}</div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Plan Dialog */}
        {editDialogOpen && planToEdit && (
          <EditPlanDialog
            plan={planToEdit}
            isOpen={editDialogOpen}
            onClose={() => setEditDialogOpen(false)}
            onSuccess={handlePlanUpdated}
          />
        )}

        {/* Cancel Plan Dialog */}
        {cancelDialogOpen && planToCancel && (
          <CancelPlanDialog
            planId={planToCancel.id}
            planTitle={planToCancel.title}
            isOpen={cancelDialogOpen}
            onClose={() => setCancelDialogOpen(false)}
            onSuccess={handlePlanCanceled}
          />
        )}

        {/* Participant Management Dialog */}
        {participantsDialogState.isOpen && participantsDialogState.planId && (
          <Dialog open={participantsDialogState.isOpen} onOpenChange={handleCloseParticipantsDialog}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden bg-white p-0">
              <DialogHeader className="p-4 border-b border-primary-100">
                <DialogTitle className="text-xl font-bold text-primary-800">Manage Participants</DialogTitle>
              </DialogHeader>
              <div className="max-h-[calc(90vh-120px)] overflow-y-auto p-4">
                <EventManagement
                  planId={participantsDialogState.planId}
                  userId={session.user.id}
                  maxParticipants={
                    myPlans.find((p) => p.id === participantsDialogState.planId)?.max_participants || null
                  }
                  onClose={handleCloseParticipantsDialog}
                />
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Withdraw Dialog */}
        {withdrawDialogOpen && participationToWithdraw && (
          <AlertDialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
            <AlertDialogContent className="bg-white border border-primary-200 rounded-lg">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-primary-800">Withdraw from Event</AlertDialogTitle>
                <AlertDialogDescription className="text-primary-500">
                  Are you sure you want to withdraw from "{participationToWithdraw.plans.title}"? This action cannot be
                  undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border border-primary-200 text-primary-700 hover:bg-primary-100">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-500 hover:bg-red-600 text-white"
                  onClick={handleWithdrawFromEvent}
                  disabled={isWithdrawing}
                >
                  {isWithdrawing ? "Withdrawing..." : "Withdraw"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </PersistentLayout>
  )
}
