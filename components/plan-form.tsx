"use client"

import type React from "react"

import { useState, useEffect, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createPlan } from "@/actions/plan-actions"
import { supabaseClient } from "@/lib/supabase"
import {
  MapPinIcon,
  UsersIcon,
  TagIcon,
  AlignLeftIcon,
  CheckCircle2,
  CalendarIcon,
  ClockIcon,
  DollarSignIcon,
} from "lucide-react"
import { SimpleCalendar } from "@/components/ui/simple-calendar" // Use the new simple calendar
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { format, addDays, startOfToday } from "date-fns"
import { ElegantTimePicker } from "./ui/elegant-time-picker"
import { ElegantAddressInput } from "./ui/elegant-address-input"
import { CategoryImageSelector } from "@/components/ui/category-image-selector"

interface PlanFormProps {
  inDialog?: boolean
  onSuccess?: () => void
}

export default function PlanForm({ inDialog = false, onSuccess }: PlanFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [userId, setUserId] = useState("")
  const [userName, setUserName] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const totalSteps = 3

  // Form field states
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<string>("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [locationCoords, setLocationCoords] = useState<{ lat?: number; lng?: number }>({})
  const [maxParticipants, setMaxParticipants] = useState("4")
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(addDays(new Date(), 1))
  const [timeString, setTimeString] = useState("18:00") // Default to 6:00 PM
  const [cost, setCost] = useState<string>("0")
  const [costError, setCostError] = useState<string>("")
  const MAX_COST = 10000 // Maximum cost allowed (e.g., $10,000)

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
        console.error("Error getting user in PlanForm:", error)
        setError("Error loading user data. Please refresh the page.")
      } finally {
        setIsLoading(false)
      }
    }

    getUser()
  }, [supabase])

  // Handle cost input validation
  const handleCostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value

    // Allow empty input (will default to 0)
    if (value === "") {
      setCost("")
      setCostError("")
      return
    }

    // Only allow numeric input with up to 2 decimal places
    const regex = /^\d+(\.\d{0,2})?$/
    if (!regex.test(value)) {
      setCostError("Please enter a valid amount")
      return
    }

    const numValue = Number.parseFloat(value)

    // Check if cost exceeds maximum
    if (numValue > MAX_COST) {
      setCostError(`Cost cannot exceed ${MAX_COST.toLocaleString()}`)
      return
    }

    setCost(value)
    setCostError("")
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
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

    if (!category) {
      setError("Please select a category for your plan")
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

    // Validate cost
    if (costError) {
      setError(costError)
      return
    }

    setIsSubmitting(true)
    setError("")

    try {
      // Create FormData manually
      const formData = new FormData()
      formData.append("title", title)
      formData.append("category", category)
      formData.append("description", description)
      formData.append("location", location)
      formData.append("maxParticipants", maxParticipants)
      formData.append("userId", userId)
      formData.append("userName", userName)
      formData.append("cost", cost || "0") // Default to 0 if empty
      formData.append("visibility", "public") // Always set to public in the regular form

      // Combine date and time
      if (selectedDate) {
        const dateTime = new Date(selectedDate)
        const [hours, minutes] = timeString.split(":").map(Number)
        dateTime.setHours(hours, minutes, 0, 0)

        // Add the combined datetime to the form
        formData.append("time", dateTime.toISOString())
      }

      // Add the location coordinates to the form if available
      if (locationCoords.lat && locationCoords.lng) {
        formData.append("latitude", locationCoords.lat.toString())
        formData.append("longitude", locationCoords.lng.toString())
      }

      const result = await createPlan(formData)

      // Show success message
      setSuccess(true)

      // Reset the form
      setTitle("")
      setCategory("")
      setDescription("")
      setLocation("")
      setLocationCoords({})
      setMaxParticipants("4")
      setSelectedDate(addDays(new Date(), 1)) // Reset to tomorrow
      setTimeString("18:00")
      setCost("0")

      // Refresh the feed
      router.refresh()

      // Call onSuccess callback if provided
      if (onSuccess) {
        setTimeout(() => {
          onSuccess()
        }, 1500)
      }

      // Hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(false)
      }, 3000)
    } catch (error) {
      console.error("Failed to create plan:", error)
      setError("Failed to create plan. Please try again.")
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
        <p className="text-gray-500">You must be signed in to create a plan.</p>
      </div>
    )
  }

  return (
    <form
      id="plan-form"
      onSubmit={handleSubmit}
      className={`space-y-4 ${
        inDialog ? "p-2" : "p-6 rounded-lg border border-purple-100 shadow-md max-h-[80vh] overflow-y-auto pr-4"
      }`}
      noValidate
    >
      {success && (
        <div className="bg-purple-50 text-purple-600 p-2 rounded-md flex items-center gap-2 text-sm">
          <CheckCircle2 className="h-4 w-4" />
          <span>Plan created successfully!</span>
        </div>
      )}

      {/* Step indicator */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          {Array.from({ length: totalSteps }).map((_, index) => (
            <div
              key={index}
              className={`h-2 w-2 rounded-full ${currentStep > index ? "bg-purple-700" : "bg-gray-300"}`}
            ></div>
          ))}
        </div>
        <span className="text-sm text-gray-500">
          Step {currentStep} of {totalSteps}
        </span>
      </div>

      {/* Step 1: Basic Details */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-800">Basic Details</h3>

          {/* Title */}
          <div>
            <Input
              id="title"
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What's your plan?"
              required
              maxLength={100}
              className="border-purple-200 focus:border-purple-500 focus:ring-purple-500"
            />
          </div>

          {/* Category Selection with Images */}
          <div>
            <Label htmlFor="category" className="text-gray-700 flex items-center gap-1.5 mb-1.5">
              <TagIcon className="h-4 w-4 text-purple-500" />
              <span>Category</span>
            </Label>
            <CategoryImageSelector value={category} onChange={setCategory} />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-gray-700 flex items-center gap-1.5 mb-1.5">
              <AlignLeftIcon className="h-4 w-4 text-purple-500" />
              <span>Description (optional)</span>
            </Label>
            <Textarea
              id="description"
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add more details about your plan..."
              className="border-purple-200 focus:border-purple-500 focus:ring-purple-500 min-h-[60px]"
            />
          </div>
        </div>
      )}

      {/* Step 2: Date, Time & Location */}
      {currentStep === 2 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-800">Date, Time & Location</h3>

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
        </div>
      )}

      {/* Step 3: Additional Details */}
      {currentStep === 3 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-800">Additional Details</h3>

          {/* Cost Field */}
          <div>
            <Label htmlFor="cost" className="text-gray-700 flex items-center gap-1.5 mb-1.5">
              <DollarSignIcon className="h-4 w-4 text-purple-500" />
              <span>Cost</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
              <Input
                id="cost"
                name="cost"
                type="text"
                inputMode="decimal"
                value={cost}
                onChange={handleCostChange}
                placeholder="0.00"
                className="pl-8 border-purple-200 focus:border-purple-500 focus:ring-purple-500"
              />
            </div>
            {costError && <p className="text-red-500 text-sm mt-1">{costError}</p>}
            <p className="text-xs text-gray-500 mt-1">
              Enter the cost for this plan (max ${MAX_COST.toLocaleString()})
            </p>
          </div>

          {/* Max Participants Dropdown */}
          <div>
            <Label htmlFor="maxParticipants" className="text-gray-700 flex items-center gap-1.5 mb-1.5">
              <UsersIcon className="h-4 w-4 text-purple-500" />
              <span>Max Participants</span>
            </Label>
            <Select value={maxParticipants} onValueChange={setMaxParticipants}>
              <SelectTrigger className="border-purple-200 focus:border-purple-500 focus:ring-purple-500">
                <SelectValue placeholder="Select max participants" />
              </SelectTrigger>
              <SelectContent>
                {[2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, 50, 100].map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} {num === 1 ? "person" : "people"}
                  </SelectItem>
                ))}
                <SelectItem value="0">Unlimited</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Summary of plan */}
          <div className="mt-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
            <h4 className="font-medium text-purple-800 mb-2">Plan Summary</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="font-medium text-purple-700 w-24">Title:</span>
                <span className="text-gray-700">{title || "Not specified"}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-purple-700 w-24">Category:</span>
                <span className="text-gray-700">{category || "Not specified"}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-purple-700 w-24">Date & Time:</span>
                <span className="text-gray-700">
                  {selectedDate ? format(selectedDate, "PPP") : "Not specified"} at {timeString || "Not specified"}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-purple-700 w-24">Location:</span>
                <span className="text-gray-700">{location || "Not specified"}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-purple-700 w-24">Cost:</span>
                <span className="text-gray-700">{cost ? `$${cost}` : "Free"}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-purple-700 w-24">Max People:</span>
                <span className="text-gray-700">
                  {maxParticipants === "0" ? "Unlimited" : `${maxParticipants} people`}
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-600 p-2 rounded-md text-sm">
          <p>{error}</p>
        </div>
      )}

      {/* Navigation buttons */}
      <div className="flex justify-between pt-4">
        {currentStep > 1 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setCurrentStep((prev) => prev - 1)}
            className="border-purple-200 text-purple-700"
          >
            Previous
          </Button>
        ) : (
          <div></div> // Empty div to maintain layout
        )}

        {currentStep < totalSteps ? (
          <Button
            type="button"
            onClick={() => setCurrentStep((prev) => prev + 1)}
            className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium"
          >
            Next
          </Button>
        ) : (
          <Button
            type="submit"
            className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium py-2"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Dropping plan..." : "Drop Plan"}
          </Button>
        )}
      </div>
    </form>
  )
}
