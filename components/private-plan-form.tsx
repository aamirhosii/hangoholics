"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { createPlan } from "@/actions/plan-actions"
import { supabaseClient } from "@/lib/supabase"
import { MapPinIcon, CalendarIcon, UserPlus, LockIcon, Loader2, AlertCircle, ClockIcon } from "lucide-react"
import { SimpleCalendar } from "@/components/ui/simple-calendar" // Use the new simple calendar
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { format, addDays, startOfToday } from "date-fns"
import { ElegantTimePicker } from "./ui/elegant-time-picker"
import { ElegantAddressInput } from "./ui/elegant-address-input"
import { searchUsers, sendPlanInvite } from "@/actions/invite-actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useDebounce } from "@/hooks/use-debounce"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface PrivatePlanFormProps {
  onSuccess?: () => void
}

interface User {
  id: string
  name: string
  username?: string
  email: string
  profile_picture?: string
}

export default function PrivatePlanForm({ onSuccess }: PrivatePlanFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [userId, setUserId] = useState("")
  const [userName, setUserName] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [calendarOpen, setCalendarOpen] = useState(false)

  // Form field states
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [locationCoords, setLocationCoords] = useState<{ lat?: number; lng?: number }>({})
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(addDays(new Date(), 1))
  const [timeString, setTimeString] = useState("18:00") // Default to 6:00 PM

  // User search states
  const [searchQuery, setSearchQuery] = useState("")
  const [users, setUsers] = useState<User[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState("")
  const [invitedUsers, setInvitedUsers] = useState<Record<string, boolean>>({})
  const [selectedUsers, setSelectedUsers] = useState<User[]>([])

  const debouncedSearchQuery = useDebounce(searchQuery, 300)

  const supabase = supabaseClient!

  // Function to handle date selection
  const handleDateChange = (date: Date) => {
    setSelectedDate(date)
    setCalendarOpen(false)
  }

  useEffect(() => {
    const getUser = async () => {
      try {
        setIsLoading(true)
        const { data: sessionData } = await supabase.auth.getSession()

        if (sessionData.session) {
          setUserId(sessionData.session.user.id)
          setUserName(
            sessionData.session.user.user_metadata?.name ||
              sessionData.session.user.email?.split("@")[0] ||
              "Anonymous",
          )
        } else {
          const { data: userData } = await supabase.auth.getUser()
          if (userData.user) {
            setUserId(userData.user.id)
            setUserName(userData.user.user_metadata?.name || userData.user.email?.split("@")[0] || "Anonymous")
          }
        }
      } catch (error) {
        console.error("Error getting user in PrivatePlanForm:", error)
        setError("Error loading user data. Please refresh the page.")
      } finally {
        setIsLoading(false)
      }
    }

    getUser()
  }, [supabase])

  // Search for users when the debounced query changes
  useEffect(() => {
    const fetchUsers = async () => {
      if (!debouncedSearchQuery || debouncedSearchQuery.length < 2) {
        setUsers([])
        return
      }

      setIsSearching(true)
      setSearchError("")

      try {
        const result = await searchUsers(debouncedSearchQuery, userId)

        if (result.error) {
          setSearchError(result.error)
          setUsers([])
        } else {
          // Filter out already selected users
          const selectedUserIds = selectedUsers.map((user) => user.id)
          const filteredUsers = (result.users || []).filter((user) => !selectedUserIds.includes(user.id))
          setUsers(filteredUsers)
        }
      } catch (err) {
        console.error("Error searching users:", err)
        setSearchError("Failed to search users")
        setUsers([])
      } finally {
        setIsSearching(false)
      }
    }

    fetchUsers()
  }, [debouncedSearchQuery, userId, selectedUsers])

  // Handle selecting a user to invite
  const handleSelectUser = (user: User) => {
    setSelectedUsers((prev) => [...prev, user])
    setUsers((prev) => prev.filter((u) => u.id !== user.id))
    setSearchQuery("")
  }

  // Handle removing a selected user
  const handleRemoveUser = (userId: string) => {
    const removedUser = selectedUsers.find((user) => user.id === userId)
    setSelectedUsers((prev) => prev.filter((user) => user.id !== userId))

    // If we're currently searching and the removed user matches the search, add them back to results
    if (
      removedUser &&
      debouncedSearchQuery &&
      (removedUser.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        (removedUser.username && removedUser.username.toLowerCase().includes(debouncedSearchQuery.toLowerCase())))
    ) {
      setUsers((prev) => [...prev, removedUser])
    }
  }

  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!userId) {
      setError("You must be signed in to create a plan")
      return
    }

    if (!selectedDate) {
      setError("Please select a date for your plan")
      return
    }

    if (!title) {
      setError("Please enter a title for your plan")
      return
    }

    if (!location) {
      setError("Please enter a location for your plan")
      return
    }

    if (!timeString) {
      setError("Please select a time for your plan")
      return
    }

    if (selectedUsers.length === 0) {
      setError("Please select at least one user to invite")
      return
    }

    setIsSubmitting(true)
    setError("")

    try {
      // Create FormData manually
      const formData = new FormData()
      formData.append("title", title)
      formData.append("category", "Social") // Default category for private plans
      formData.append("description", description)
      formData.append("location", location)
      formData.append("maxParticipants", selectedUsers.length + 1 + "") // Selected users + creator
      formData.append("userId", userId)
      formData.append("userName", userName)
      formData.append("cost", "0") // Default to free
      formData.append("visibility", "private") // Always private

      // Combine date and time
      const dateTime = new Date(selectedDate!)
      const [hours, minutes] = timeString.split(":").map(Number)
      dateTime.setHours(hours, minutes)

      // Add the combined datetime to the form
      formData.append("time", dateTime.toISOString())

      // Add the location coordinates to the form if available
      if (locationCoords.lat && locationCoords.lng) {
        formData.append("latitude", locationCoords.lat.toString())
        formData.append("longitude", locationCoords.lng.toString())
      }

      const result = await createPlan(formData)

      if (!result || !result.id) {
        throw new Error("Failed to create plan")
      }

      // Send invites to all selected users
      const planId = result.id
      const invitePromises = selectedUsers.map(async (user) => {
        // Send the invite
        const inviteResult = await sendPlanInvite(planId, userId, user.id)

        // This will trigger a notification for the invited user
        // The notification system is handled in the invite-actions.ts file
        return inviteResult
      })

      await Promise.all(invitePromises)

      // Show success message
      setSuccess(true)

      // Reset the form
      setTitle("")
      setDescription("")
      setLocation("")
      setLocationCoords({})
      setSelectedDate(addDays(new Date(), 1))
      setTimeString("18:00")
      setSelectedUsers([])

      // Refresh the feed
      router.refresh()

      // Call onSuccess callback if provided
      if (onSuccess) {
        setTimeout(() => {
          onSuccess()
        }, 1500)
      }

      // Redirect to the plan page
      setTimeout(() => {
        router.push(`/plan/${planId}`)
      }, 1500)
    } catch (error) {
      console.error("Failed to create private plan:", error)
      setError("Failed to create private plan. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center p-4">
        <div className="animate-spin h-6 w-6 border-4 border-purple-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  if (!userId) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500">You must be signed in to create a private plan.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {success && (
        <Alert className="bg-green-50 text-green-700 border-green-200">
          <AlertDescription>Private plan created successfully! Invitations have been sent.</AlertDescription>
        </Alert>
      )}

      <Alert className="bg-amber-50 text-amber-700 border-amber-200">
        <AlertCircle className="h-4 w-4 mr-2" />
        <AlertDescription>
          Private plans require admin verification before they become active. You'll be notified once your plan is
          approved.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        {/* Title */}
        <div>
          <Label htmlFor="title" className="text-gray-700">
            Title
          </Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What's your private plan?"
            required
            maxLength={100}
            className="border-purple-200 focus:border-purple-500 focus:ring-purple-500"
          />
        </div>

        {/* Description */}
        <div>
          <Label htmlFor="description" className="text-gray-700 flex items-center gap-1.5">
            <span>Description (optional)</span>
          </Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add more details about your plan..."
            className="border-purple-200 focus:border-purple-500 focus:ring-purple-500 min-h-[60px]"
          />
        </div>

        {/* Date and Time */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Date Picker with Calendar Dialog */}
          <div className="flex flex-col space-y-1.5">
            <Label htmlFor="date-picker-button" className="text-gray-700 flex items-center gap-1.5">
              <CalendarIcon className="h-4 w-4 text-purple-500" />
              <span>Date</span>
            </Label>
            <Button
              id="date-picker-button"
              type="button"
              variant="outline"
              onClick={() => setCalendarOpen(true)}
              className="w-full justify-start text-left font-normal border-purple-200 hover:bg-purple-50 h-10"
            >
              <CalendarIcon className="mr-2 h-4 w-4 text-purple-500" />
              {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
            </Button>

            {/* Calendar Dialog */}
            <Dialog open={calendarOpen} onOpenChange={setCalendarOpen}>
              <DialogContent className="sm:max-w-[425px] p-0">
                <DialogHeader className="px-4 pt-4 pb-0">
                  <DialogTitle>Select a date</DialogTitle>
                </DialogHeader>
                <div className="px-4 py-4">
                  <SimpleCalendar
                    selectedDate={selectedDate}
                    onDateChange={handleDateChange}
                    minDate={startOfToday()}
                    className="mx-auto"
                  />
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Time Input */}
          <div>
            <ElegantTimePicker
              value={timeString}
              onChange={setTimeString}
              label={
                <>
                  <ClockIcon className="h-4 w-4 text-purple-500" />
                  <span>Time</span>
                </>
              }
              className="border-purple-200 focus:border-purple-500 focus:ring-purple-500"
            />
          </div>
        </div>

        {/* Location */}
        <div>
          <Label htmlFor="location" className="text-gray-700 flex items-center gap-1.5 mb-1.5">
            <MapPinIcon className="h-4 w-4 text-purple-500" />
            <span>Where?</span>
          </Label>
          <ElegantAddressInput
            value={location}
            onChange={(address, lat, lng) => {
              setLocation(address)
              setLocationCoords({ lat, lng })
            }}
            className="border-purple-200 focus:border-purple-500 focus:ring-purple-500"
          />
        </div>

        {/* User Search */}
        <div className="mt-6">
          <Label className="text-gray-700 flex items-center gap-1.5 mb-2">
            <UserPlus className="h-4 w-4 text-purple-500" />
            <span>Invite People</span>
          </Label>

          {/* Selected Users */}
          {selectedUsers.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {selectedUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-full pl-1 pr-2 py-1"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={user.profile_picture || ""} alt={user.name} />
                    <AvatarFallback className="bg-purple-200 text-purple-700 text-xs">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm text-purple-700">{user.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0 rounded-full hover:bg-purple-200 text-purple-500"
                    onClick={() => handleRemoveUser(user.id)}
                  >
                    ×
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="relative">
            <Input
              type="text"
              placeholder="Search users to invite..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border-purple-200 focus:border-purple-500 focus:ring-purple-500"
            />
            {isSearching && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <Loader2 className="h-4 w-4 animate-spin text-purple-500" />
              </div>
            )}
          </div>

          {searchError && <p className="text-red-500 text-sm mt-1">{searchError}</p>}

          {/* Search Results */}
          {users.length > 0 && (
            <div className="mt-2 border border-purple-100 rounded-md overflow-hidden max-h-48 overflow-y-auto">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-2 hover:bg-purple-50 cursor-pointer border-b border-purple-100 last:border-b-0"
                  onClick={() => handleSelectUser(user)}
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.profile_picture || ""} alt={user.name} />
                      <AvatarFallback className="bg-purple-100 text-purple-700">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{user.name}</p>
                      <p className="text-xs text-gray-500">
                        {user.username ? `@${user.username}` : user.email.split("@")[0]}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 rounded-full hover:bg-purple-200 text-purple-700"
                  >
                    +
                  </Button>
                </div>
              ))}
            </div>
          )}

          {debouncedSearchQuery.length > 0 && users.length === 0 && !isSearching && (
            <p className="text-sm text-gray-500 mt-2">No users found matching "{debouncedSearchQuery}"</p>
          )}

          <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
            <LockIcon className="h-3 w-3" />
            Only invited people will be able to see this plan
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="bg-red-50 text-red-700 border-red-200">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end pt-4">
        <Button
          type="submit"
          className="bg-purple-600 hover:bg-purple-700 text-white font-medium"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <LockIcon className="h-4 w-4 mr-2" />
              Create Private Plan
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
