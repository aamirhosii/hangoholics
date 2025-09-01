"use client"

import { useState, useEffect, useCallback } from "react"
import { formatDistanceToNow, parseISO, format, isPast, isFuture, isToday } from "date-fns"
import type { Plan } from "@/lib/types"
import {
  CalendarIcon,
  MapPinIcon,
  ClockIcon,
  TrashIcon,
  AlertCircleIcon,
  RefreshCcw,
  Edit,
  Users,
  Lock,
  Globe,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { supabaseClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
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
import { useRouter } from "next/navigation"
import Link from "next/link"
import { deletePlan } from "@/actions/plan-actions"
import EditPlanDialog from "@/components/edit-plan-dialog"
import EventManagement from "@/components/event-management"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import PlanInvitesList from "@/components/plan-invites-list"

interface MyPlansListProps {
  userId: string
}

export default function MyPlansList({ userId }: MyPlansListProps) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [planToDelete, setPlanToDelete] = useState<string | null>(null)
  const [planToEdit, setPlanToEdit] = useState<Plan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [openAccordion, setOpenAccordion] = useState<string | null>(null)
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all")
  const [timeFilter, setTimeFilter] = useState<"upcoming" | "past">("upcoming")
  const [planToManageInvites, setPlanToManageInvites] = useState<string | null>(null)
  const router = useRouter()
  const supabase = supabaseClient!

  const fetchUserPlans = useCallback(
    async (showLoading = true) => {
      if (!userId) {
        console.error("No user ID provided to MyPlansList")
        setError("User ID is missing. Please try signing in again.")
        setLoading(false)
        return
      }

      try {
        if (showLoading) {
          setIsRefreshing(true)
        }

        console.log("Fetching plans for user:", userId)

        const { data, error } = await supabase
          .from("plans")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })

        if (error) {
          console.error("Error fetching user plans:", error)
          throw error
        }

        console.log("Fetched plans:", data)
        setPlans(data || [])
        setError(null)
        setLastUpdated(new Date())
      } catch (error) {
        console.error("Error fetching user plans:", error)
        setError("Failed to load your plans. Please try again.")
      } finally {
        setLoading(false)
        setIsRefreshing(false)
      }
    },
    [supabase, userId],
  )

  useEffect(() => {
    // Initial fetch
    if (userId) {
      console.log("Initial fetch for user:", userId)
      fetchUserPlans()
    } else {
      console.error("No userId provided to MyPlansList component")
      setError("User ID is missing. Please try signing in again.")
      setLoading(false)
    }

    // Set up polling interval
    const intervalId = setInterval(() => {
      if (userId) {
        fetchUserPlans(false) // Don't show loading indicator for background refreshes
      }
    }, 30000) // Poll every 30 seconds (increased from 10 to reduce potential state updates)

    // Cleanup function
    return () => {
      clearInterval(intervalId)
    }
  }, [fetchUserPlans, userId])

  async function handleDeletePlan(planId: string) {
    if (!userId) {
      setError("You must be signed in to delete a plan")
      return
    }

    try {
      setIsDeleting(true)

      // Use the server action to delete the plan
      await deletePlan(planId, userId)

      // Remove the deleted plan from the state
      setPlans((prevPlans) => prevPlans.filter((plan) => plan.id !== planId))
      setPlanToDelete(null)
      router.refresh()
    } catch (error) {
      console.error("Error deleting plan:", error)
      setError("Failed to delete plan. Please try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  // Format date and time separately
  const formatEventDate = (dateString: string) => {
    try {
      if (!dateString) return "No date specified"
      const date = parseISO(dateString)
      return format(date, "EEEE, MMMM d, yyyy")
    } catch (error) {
      console.error("Error formatting event date:", error)
      return "Invalid date"
    }
  }

  const formatEventTime = (dateString: string) => {
    try {
      if (!dateString) return "No time specified"
      const date = parseISO(dateString)
      return format(date, "h:mm a")
    } catch (error) {
      console.error("Error formatting event time:", error)
      return "Invalid time"
    }
  }

  // Format the last updated time
  const formatLastUpdated = () => {
    return format(lastUpdated, "h:mm:ss a")
  }

  // Handle plan update
  const handlePlanUpdated = (updatedPlan: Plan) => {
    setPlans((prevPlans) => prevPlans.map((plan) => (plan.id === updatedPlan.id ? updatedPlan : plan)))
    setPlanToEdit(null)
  }

  // Handle accordion state change
  const handleAccordionChange = (value: string) => {
    setOpenAccordion(value === openAccordion ? null : value)
  }

  // Handle edit button click
  const handleEditClick = useCallback((plan: Plan) => {
    setPlanToEdit(plan)
  }, [])

  // Handle manage invites button click
  const handleManageInvitesClick = useCallback((planId: string) => {
    setPlanToManageInvites(planId)
  }, [])

  // Filter plans based on visibility and time
  const filteredPlans = plans.filter((plan) => {
    // First filter by visibility
    const visibilityMatch =
      visibilityFilter === "all"
        ? true
        : visibilityFilter === "public"
          ? plan.visibility === "public" || !plan.visibility
          : visibilityFilter === "private"
            ? plan.visibility === "private"
            : true

    if (!visibilityMatch) return false

    // Then filter by time
    try {
      const planDate = parseISO(plan.time)
      if (timeFilter === "upcoming") {
        return isToday(planDate) || isFuture(planDate)
      } else {
        return isPast(planDate) && !isToday(planDate)
      }
    } catch (e) {
      console.error("Error parsing date:", e)
      return timeFilter === "upcoming" // Default to showing in upcoming if date parsing fails
    }
  })

  // Count plans by visibility and time
  const publicPlansCount = plans.filter((p) => p.visibility === "public" || !p.visibility).length
  const privatePlansCount = plans.filter((p) => p.visibility === "private").length
  const upcomingPlansCount = plans.filter((p) => {
    try {
      const planDate = parseISO(p.time)
      return isToday(planDate) || isFuture(planDate)
    } catch (e) {
      return true // Default to upcoming if date parsing fails
    }
  }).length
  const pastPlansCount = plans.filter((p) => {
    try {
      const planDate = parseISO(p.time)
      return isPast(planDate) && !isToday(planDate)
    } catch (e) {
      return false // Default to not past if date parsing fails
    }
  }).length

  if (loading) {
    return (
      <div className="flex justify-center p-10 bg-white rounded-xl border-2 border-purple-200 shadow-md">
        <div className="animate-spin h-8 w-8 border-4 border-purple-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 bg-white rounded-xl border-2 border-purple-200 shadow-md">
        <div className="flex items-center gap-2 text-red-500 mb-4">
          <AlertCircleIcon className="h-5 w-5" />
          <p className="font-medium">{error}</p>
        </div>
        <Button
          onClick={() => fetchUserPlans()}
          variant="outline"
          className="border-2 border-[#e5d5f0] text-[#9b7cb0] hover:bg-[#f0e6f5] rounded-full"
          disabled={isRefreshing}
        >
          {isRefreshing ? (
            <span className="flex items-center gap-1">
              <RefreshCcw className="h-3 w-3 animate-spin" />
              Refreshing...
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <RefreshCcw className="h-3 w-3" />
              Try Again
            </span>
          )}
        </Button>
      </div>
    )
  }

  if (plans.length === 0) {
    return (
      <div className="text-center p-10 bg-white rounded-xl border-2 border-purple-200 shadow-md">
        <p className="text-gray-500 mb-6">You haven't dropped any plans yet.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center w-full max-w-full overflow-hidden">
          <div className="w-full sm:w-auto box-border">
            <Link href="/" className="w-full sm:w-auto box-border">
              <Button className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black rounded-full w-full box-border px-4">
                Create Public Plan
              </Button>
            </Link>
          </div>
          <div className="w-full sm:w-auto box-border">
            <Button
              onClick={() => document.querySelector('[data-private-plan-button="true"]')?.click()}
              className="bg-purple-500 hover:bg-purple-600 text-white rounded-full flex items-center gap-1.5 w-full box-border px-4"
            >
              <Lock className="h-3.5 w-3.5" />
              Create Private Plan
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Your Plans ({plans.length})</h2>
          <p className="text-xs text-gray-500 mt-1">Last updated: {formatLastUpdated()}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchUserPlans()}
            disabled={isRefreshing}
            className="border-2 border-purple-200 text-purple-600 hover:bg-purple-50 rounded-full"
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
          <div className="flex gap-2">
            <Link href="/">
              <Button className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black rounded-full flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                Create Public Plan
              </Button>
            </Link>
            <Button
              onClick={() => document.querySelector('[data-private-plan-button="true"]')?.click()}
              className="bg-purple-500 hover:bg-purple-600 text-white rounded-full flex items-center gap-1.5"
            >
              <Lock className="h-3.5 w-3.5" />
              Create Private Plan
            </Button>
          </div>
        </div>
      </div>

      <div className="mb-6 space-y-4">
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="bg-white border border-purple-100 p-1 rounded-full">
            <TabsTrigger
              value="upcoming"
              className="rounded-full data-[state=active]:bg-purple-100 data-[state=active]:text-purple-800"
              onClick={() => setTimeFilter("upcoming")}
            >
              Upcoming Plans ({upcomingPlansCount})
            </TabsTrigger>
            <TabsTrigger
              value="past"
              className="rounded-full data-[state=active]:bg-purple-100 data-[state=active]:text-purple-800"
              onClick={() => setTimeFilter("past")}
            >
              Past Plans ({pastPlansCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="bg-white border border-purple-100 p-1 rounded-full">
            <TabsTrigger
              value="all"
              className="rounded-full data-[state=active]:bg-purple-100 data-[state=active]:text-purple-800"
              onClick={() => setVisibilityFilter("all")}
            >
              All Plans ({timeFilter === "upcoming" ? upcomingPlansCount : pastPlansCount})
            </TabsTrigger>
            <TabsTrigger
              value="public"
              className="rounded-full data-[state=active]:bg-purple-100 data-[state=active]:text-purple-800"
              onClick={() => setVisibilityFilter("public")}
            >
              <Globe className="h-3.5 w-3.5 mr-1.5" />
              Public (
              {
                plans.filter(
                  (p) =>
                    (p.visibility === "public" || !p.visibility) &&
                    (timeFilter === "upcoming"
                      ? isToday(parseISO(p.time)) || isFuture(parseISO(p.time))
                      : isPast(parseISO(p.time)) && !isToday(parseISO(p.time))),
                ).length
              }
              )
            </TabsTrigger>
            <TabsTrigger
              value="private"
              className="rounded-full data-[state=active]:bg-purple-100 data-[state=active]:text-purple-800"
              onClick={() => setVisibilityFilter("private")}
            >
              <Lock className="h-3.5 w-3.5 mr-1.5" />
              Private (
              {
                plans.filter(
                  (p) =>
                    p.visibility === "private" &&
                    (timeFilter === "upcoming"
                      ? isToday(parseISO(p.time)) || isFuture(parseISO(p.time))
                      : isPast(parseISO(p.time)) && !isToday(parseISO(p.time))),
                ).length
              }
              )
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-4">
        {filteredPlans.length === 0 ? (
          <div className="text-center p-8 bg-white rounded-xl border-2 border-purple-200 shadow-md">
            <p className="text-gray-500">
              No {visibilityFilter !== "all" ? visibilityFilter : ""} {timeFilter} plans found.
            </p>
            {timeFilter === "upcoming" && (
              <div className="flex flex-col sm:flex-row gap-3 justify-center w-full max-w-full overflow-hidden">
                <div className="w-full sm:w-auto box-border">
                  <Link href="/" className="w-full sm:w-auto box-border">
                    <Button className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black rounded-full w-full box-border px-4">
                      Create Public Plan
                    </Button>
                  </Link>
                </div>
                <div className="w-full sm:w-auto box-border">
                  <Button
                    onClick={() => document.querySelector('[data-private-plan-button="true"]')?.click()}
                    className="bg-purple-500 hover:bg-purple-600 text-white rounded-full flex items-center gap-1.5 w-full box-border px-4"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Create Private Plan
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          filteredPlans.map((plan) => (
            <Accordion
              key={plan.id}
              type="single"
              collapsible
              className="w-full"
              value={openAccordion === plan.id ? plan.id : ""}
              onValueChange={handleAccordionChange}
            >
              <AccordionItem value={plan.id} className="border-0">
                <div className="bg-white rounded-xl border-2 border-[#e5d5f0] p-6 shadow-md hover:shadow-lg transition-shadow card-mobile-friendly w-full max-w-full box-border">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-800">{plan.title}</h3>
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
                      {isPast(parseISO(plan.time)) && !isToday(parseISO(plan.time)) && (
                        <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200 rounded-full">
                          Past
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-[#f0e6f5] text-[#9b7cb0] border-[#e5d5f0] rounded-full">
                        {plan.category || "Uncategorized"}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-gray-500 hover:text-[#9b7cb0] hover:bg-[#f0e6f5] rounded-full"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleEditClick(plan)
                        }}
                      >
                        <Edit className="h-4 w-4" />
                        <span className="sr-only">Edit plan</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full"
                        onClick={(e) => {
                          e.stopPropagation()
                          setPlanToDelete(plan.id)
                        }}
                      >
                        <TrashIcon className="h-4 w-4" />
                        <span className="sr-only">Delete plan</span>
                      </Button>
                    </div>
                  </div>

                  {plan.description && (
                    <p className="text-gray-600 text-sm mb-4 border-l-2 border-purple-200 pl-3 py-1">
                      {plan.description}
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mb-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <CalendarIcon className="h-4 w-4 text-[#9b7cb0] flex-shrink-0" />
                      <span>{formatEventDate(plan.time)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <ClockIcon className="h-4 w-4 text-[#9b7cb0] flex-shrink-0" />
                      <span>{formatEventTime(plan.time)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                    <MapPinIcon className="h-4 w-4 text-purple-500 flex-shrink-0" />
                    <span className="break-words">{plan.location}</span>
                  </div>

                  {plan.max_participants && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                      <span className="text-purple-500">Max participants:</span>
                      <span>{plan.max_participants}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1 text-xs text-gray-500 mt-3 pt-3 border-t border-gray-100">
                    <span>Posted {formatDistanceToNow(parseISO(plan.created_at), { addSuffix: true })}</span>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <AccordionTrigger className="py-2 flex-1">
                      <div className="flex items-center gap-2 text-[#9b7cb0]">
                        <Users className="h-4 w-4" />
                        <span>Manage Participants</span>
                      </div>
                    </AccordionTrigger>

                    {plan.visibility === "private" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-purple-600 border-purple-200 hover:bg-purple-50 rounded-full"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleManageInvitesClick(plan.id)
                        }}
                      >
                        <Lock className="h-3.5 w-3.5 mr-1.5" />
                        Manage Invites
                      </Button>
                    )}
                  </div>
                </div>

                <AccordionContent className="pt-0">
                  <div className="bg-white rounded-b-xl border-2 border-t-0 border-[#e5d5f0] p-6 -mt-4">
                    {/* Only render EventManagement when accordion is open */}
                    {openAccordion === plan.id && (
                      <EventManagement
                        planId={plan.id}
                        userId={userId}
                        maxParticipants={plan.max_participants || null}
                      />
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          ))
        )}
      </div>

      <AlertDialog open={!!planToDelete} onOpenChange={(open) => !open && setPlanToDelete(null)}>
        <AlertDialogContent className="bg-white border-2 border-[#e5d5f0] rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this plan. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-2 border-[#e5d5f0] text-gray-600 hover:bg-gray-50 rounded-full">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 hover:bg-red-600 text-white rounded-full"
              onClick={() => planToDelete && handleDeletePlan(planToDelete)}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {planToEdit && (
        <EditPlanDialog
          plan={planToEdit}
          isOpen={!!planToEdit}
          onClose={() => setPlanToEdit(null)}
          onPlanUpdated={handlePlanUpdated}
        />
      )}

      {planToManageInvites && (
        <AlertDialog open={!!planToManageInvites} onOpenChange={(open) => !open && setPlanToManageInvites(null)}>
          <AlertDialogContent className="bg-white border-2 border-[#e5d5f0] rounded-xl max-w-3xl max-h-[80vh] overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Manage Plan Invites
              </AlertDialogTitle>
              <AlertDialogDescription>
                Invite people to your private plan or manage existing invitations.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="py-4">
              <PlanInvitesList planId={planToManageInvites} />
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel className="border-2 border-[#e5d5f0] text-gray-600 hover:bg-gray-50 rounded-full">
                Close
              </AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
