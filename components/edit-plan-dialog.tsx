"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ElegantTimePicker } from "./ui/elegant-time-picker"
import { ElegantAddressInput } from "./ui/elegant-address-input"
import { CalendarIcon, Pencil } from "lucide-react"
import { format, parseISO } from "date-fns"
import { cn } from "@/lib/utils"
import type { Plan } from "@/lib/types"
import { getSupabaseClient } from "@/lib/supabase-client"
import { useRouter } from "next/navigation"

interface EditPlanDialogProps {
  plan: Plan | null
  isOpen: boolean
  onClose: () => void
  onSuccess?: (updatedPlan: Plan) => void
}

const categories = [
  { id: "Social", name: "Social", icon: "🎉" },
  { id: "Sports", name: "Sports", icon: "⚽" },
  { id: "Food", name: "Food", icon: "🍔" },
  { id: "Entertainment", name: "Entertainment", icon: "🎭" },
  { id: "Education", name: "Education", icon: "📚" },
  { id: "Business", name: "Business", icon: "💼" },
  { id: "Travel", name: "Travel", icon: "✈️" },
  { id: "Video Games", name: "Video Games", icon: "🎮" },
  { id: "Other", name: "Other", icon: "✨" },
]

// Helper function to normalize category
const normalizeCategory = (category: string): string => {
  const lowerCategory = category.toLowerCase()

  if (lowerCategory === "sport" || lowerCategory === "sports") return "Sports"
  if (lowerCategory === "food" || lowerCategory === "dining") return "Food"
  if (lowerCategory === "entertainment" || lowerCategory === "music") return "Entertainment"
  if (lowerCategory === "social" || lowerCategory === "party") return "Social"
  if (lowerCategory === "education" || lowerCategory === "study") return "Education"
  if (lowerCategory === "business" || lowerCategory === "work") return "Business"
  if (lowerCategory === "travel" || lowerCategory === "trip") return "Travel"
  if (lowerCategory === "video games" || lowerCategory === "gaming") return "Video Games"

  // If no match found, return the original category
  return category
}

export default function EditPlanDialog({ plan, isOpen, onClose, onSuccess }: EditPlanDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // Form state
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [time, setTime] = useState("")
  const [location, setLocation] = useState("")
  const [category, setCategory] = useState("")
  const [maxParticipants, setMaxParticipants] = useState("")

  // Initialize form data when plan changes or dialog opens
  useEffect(() => {
    if (isOpen && plan) {
      try {
        const planDate = parseISO(plan.time)
        const hours = planDate.getHours().toString().padStart(2, "0")
        const minutes = planDate.getMinutes().toString().padStart(2, "0")

        setTitle(plan.title || "")
        setDescription(plan.description || "")
        setDate(planDate)
        setTime(`${hours}:${minutes}`)
        setLocation(plan.location || "")
        setCategory(plan.category || "")
        setMaxParticipants(plan.max_participants?.toString() || "")
        setError(null)
      } catch (error) {
        console.error("Error parsing plan date:", error)
        // Fallback to current date if parsing fails
        const now = new Date()
        setTitle(plan.title || "")
        setDescription(plan.description || "")
        setDate(now)
        setTime(`${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`)
        setLocation(plan.location || "")
        setCategory(plan.category || "")
        setMaxParticipants(plan.max_participants?.toString() || "")
      }
    }
  }, [isOpen, plan])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title || !date || !time || !location || !category) {
      setError("Please fill in all required fields")
      return
    }

    try {
      setIsSubmitting(true)
      setError(null)

      // Combine date and time
      const dateTime = new Date(date!)
      const [hours, minutes] = time.split(":").map(Number)
      dateTime.setHours(hours, minutes)

      // Get the Supabase client
      const supabase = getSupabaseClient()

      // Update the plan directly using the client-side Supabase client
      // Removed the updated_at field since it doesn't exist in the schema
      const { data, error } = await supabase
        .from("plans")
        .update({
          title,
          description: description || null,
          time: dateTime.toISOString(),
          location,
          category: normalizeCategory(category),
          max_participants: maxParticipants ? Number.parseInt(maxParticipants, 10) : null,
        })
        .eq("id", plan!.id)
        .select()
        .single()

      if (error) {
        throw new Error(error.message)
      }

      // Call success callback if provided
      if (onSuccess && data) {
        onSuccess(data as Plan)
      }

      // Refresh the page to show updated data
      router.refresh()

      // Close the dialog after successful update
      onClose()
    } catch (err) {
      console.error("Error updating plan:", err)
      setError(err instanceof Error ? err.message : "Failed to update plan")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden max-h-[90vh]">
        <DialogHeader className="p-6 bg-white border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold text-gray-800">Edit Plan</DialogTitle>
            <Pencil className="h-5 w-5 text-gray-500" />
          </div>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Plan title"
                className="w-full px-3 py-2 rounded-lg border bg-white focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal border bg-white",
                      !date && "text-gray-500",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Time</label>
              <ElegantTimePicker value={time} onChange={setTime} />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Location</label>
              <ElegantAddressInput value={location} onChange={setLocation} />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <div className="grid grid-cols-4 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      "flex flex-col items-center justify-center p-2 rounded-lg border transition-all",
                      category === cat.id
                        ? "border-gray-500 bg-gray-50 text-gray-700"
                        : "border-gray-200 hover:border-gray-300 bg-white",
                    )}
                  >
                    <span className="text-xl mb-1">{cat.icon}</span>
                    <span className="text-xs font-medium">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Max Participants</label>
              <select
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border bg-white focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all"
              >
                <option value="">Unlimited</option>
                {[2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map((num) => (
                  <option key={num} value={num}>
                    {num} people
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your plan..."
                className="min-h-[80px] resize-none"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
            )}

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black">
                {isSubmitting ? "Updating..." : "Update Plan"}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
