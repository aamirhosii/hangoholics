"use client"

import { useState, useEffect } from "react"
import { getUserPendingInvites, respondToInvite } from "@/actions/invite-actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Check, X, MapPin, Calendar } from "lucide-react"
import { formatDistanceToNow, format } from "date-fns"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface PendingInvitesProps {
  userId: string
}

interface Invite {
  id: string
  created_at: string
  plan: {
    id: string
    title: string
    description: string
    location: string
    start_date: string
    end_date: string
    image_url: string
  }
  sender: {
    id: string
    name: string
    username?: string
    profile_picture?: string
  }
}

export function PendingInvites({ userId }: PendingInvitesProps) {
  const [invites, setInvites] = useState<Invite[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [respondingInvites, setRespondingInvites] = useState<Record<string, boolean>>({})

  // Fetch pending invites on component mount
  useEffect(() => {
    const fetchInvites = async () => {
      setIsLoading(true)
      setError("")

      try {
        const result = await getUserPendingInvites(userId)

        if (result.error) {
          setError(result.error)
        } else {
          setInvites(result.invites || [])
        }
      } catch (err) {
        console.error("Error fetching pending invites:", err)
        setError("Failed to load invitations")
      } finally {
        setIsLoading(false)
      }
    }

    fetchInvites()
  }, [userId])

  // Handle responding to an invite
  const handleRespondToInvite = async (inviteId: string, response: "accepted" | "declined") => {
    setRespondingInvites((prev) => ({ ...prev, [inviteId]: true }))
    setError("")

    try {
      const result = await respondToInvite(inviteId, userId, response)

      if (result.error) {
        setError(result.error)
      } else {
        // Remove the responded invite from the list
        setInvites((prev) => prev.filter((invite) => invite.id !== inviteId))
      }
    } catch (err) {
      console.error("Error responding to invite:", err)
      setError("Failed to respond to invitation")
    } finally {
      setRespondingInvites((prev) => ({ ...prev, [inviteId]: false }))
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

  // Format date range for display
  const formatDateRange = (startDate: string, endDate: string) => {
    const start = new Date(startDate)
    const end = new Date(endDate)

    // If same day
    if (start.toDateString() === end.toDateString()) {
      return `${format(start, "MMM d, yyyy")} · ${format(start, "h:mm a")} - ${format(end, "h:mm a")}`
    }

    // Different days
    return `${format(start, "MMM d")} - ${format(end, "MMM d, yyyy")}`
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive" className="bg-red-50 text-red-700 border-red-200">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (invites.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-800">Pending Invitations</h2>

      <div className="grid gap-4 md:grid-cols-2">
        {invites.map((invite) => (
          <Card key={invite.id} className="overflow-hidden">
            {invite.plan.image_url && (
              <div className="h-32 overflow-hidden">
                <img
                  src={invite.plan.image_url || "/placeholder.svg"}
                  alt={invite.plan.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <CardHeader className="pb-2">
              <div className="flex items-center gap-2 mb-2">
                <Avatar className="h-6 w-6 border border-gray-200">
                  <AvatarImage src={invite.sender.profile_picture || ""} alt={invite.sender.name} />
                  <AvatarFallback className="bg-purple-100 text-purple-700 text-xs">
                    {getInitials(invite.sender.name)}
                  </AvatarFallback>
                </Avatar>
                <CardDescription>
                  {invite.sender.name} invited you{" "}
                  {formatDistanceToNow(new Date(invite.created_at), { addSuffix: true })}
                </CardDescription>
              </div>
              <CardTitle className="text-lg">{invite.plan.title}</CardTitle>
            </CardHeader>

            <CardContent className="pb-2">
              {invite.plan.description && (
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{invite.plan.description}</p>
              )}

              {invite.plan.location && (
                <div className="flex items-center text-sm text-gray-600 mb-1">
                  <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
                  <span className="truncate">{invite.plan.location}</span>
                </div>
              )}

              {invite.plan.start_date && invite.plan.end_date && (
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="h-4 w-4 mr-1 flex-shrink-0" />
                  <span>{formatDateRange(invite.plan.start_date, invite.plan.end_date)}</span>
                </div>
              )}
            </CardContent>

            <CardFooter className="pt-2 flex justify-between">
              <Button
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => handleRespondToInvite(invite.id, "declined")}
                disabled={respondingInvites[invite.id]}
              >
                {respondingInvites[invite.id] ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <X className="h-4 w-4 mr-1" /> Decline
                  </>
                )}
              </Button>

              <Button
                size="sm"
                className="bg-purple-600 hover:bg-purple-700 text-white"
                onClick={() => handleRespondToInvite(invite.id, "accepted")}
                disabled={respondingInvites[invite.id]}
              >
                {respondingInvites[invite.id] ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-1" /> Accept
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
