"use client"

import { useState, useEffect } from "react"
import { supabaseClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { UserPlus, X, RefreshCw, Search, AlertCircle, User } from "lucide-react"
import { searchUsers, sendPlanInvite, cancelPlanInvite } from "@/actions/invite-actions"
import { formatDistanceToNow, parseISO } from "date-fns"

interface PlanInvitesListProps {
  planId: string
}

// Define the component as a named function first
export function PlanInvitesList({ planId }: PlanInvitesListProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [invites, setInvites] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedUsers, setSelectedUsers] = useState<any[]>([])
  const [isSending, setIsSending] = useState(false)
  const [isCanceling, setIsCanceling] = useState(false)
  const supabase = supabaseClient!

  // Fetch existing invites
  useEffect(() => {
    async function fetchInvites() {
      try {
        setIsLoading(true)
        const { data, error } = await supabase
          .from("plan_invites")
          .select("*, users:invited_user_id(*)")
          .eq("plan_id", planId)
          .order("created_at", { ascending: false })

        if (error) throw error
        setInvites(data || [])
      } catch (err) {
        console.error("Error fetching invites:", err)
        setError("Failed to load invites. Please try again.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchInvites()
  }, [planId, supabase])

  // Handle search
  const handleSearch = async () => {
    if (!searchQuery.trim()) return

    try {
      setIsSearching(true)
      setError(null)

      const results = await searchUsers(searchQuery)

      // Filter out users who already have invites
      const invitedUserIds = invites.map((invite) => invite.invited_user_id)
      const filteredResults = results.filter((user) => !invitedUserIds.includes(user.id))

      setSearchResults(filteredResults)
    } catch (err) {
      console.error("Error searching users:", err)
      setError("Failed to search users. Please try again.")
    } finally {
      setIsSearching(false)
    }
  }

  // Handle user selection
  const handleSelectUser = (user: any) => {
    if (!selectedUsers.some((u) => u.id === user.id)) {
      setSelectedUsers([...selectedUsers, user])
    }
    setSearchQuery("")
    setSearchResults([])
  }

  // Handle removing a selected user
  const handleRemoveUser = (userId: string) => {
    setSelectedUsers(selectedUsers.filter((user) => user.id !== userId))
  }

  // Handle sending invites
  const handleSendInvites = async () => {
    if (selectedUsers.length === 0) return

    try {
      setIsSending(true)
      setError(null)

      for (const user of selectedUsers) {
        await sendPlanInvite(planId, user.id)
      }

      // Refresh invites list
      const { data, error } = await supabase
        .from("plan_invites")
        .select("*, users:invited_user_id(*)")
        .eq("plan_id", planId)
        .order("created_at", { ascending: false })

      if (error) throw error
      setInvites(data || [])

      // Clear selected users
      setSelectedUsers([])
    } catch (err) {
      console.error("Error sending invites:", err)
      setError("Failed to send invites. Please try again.")
    } finally {
      setIsSending(false)
    }
  }

  // Handle canceling an invite
  const handleCancelInvite = async (inviteId: string) => {
    try {
      setIsCanceling(true)
      await cancelPlanInvite(inviteId)

      // Update local state
      setInvites(invites.filter((invite) => invite.id !== inviteId))
    } catch (err) {
      console.error("Error canceling invite:", err)
      setError("Failed to cancel invite. Please try again.")
    } finally {
      setIsCanceling(false)
    }
  }

  // Format status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-200 rounded-full">
            Pending
          </Badge>
        )
      case "accepted":
        return (
          <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200 rounded-full">
            Accepted
          </Badge>
        )
      case "declined":
        return (
          <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200 rounded-full">
            Declined
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200 rounded-full">
            {status}
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-gray-700">Invite People</h3>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-8"
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full"
              onClick={handleSearch}
              disabled={isSearching || !searchQuery.trim()}
            >
              {isSearching ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>
          <Button
            onClick={handleSearch}
            disabled={isSearching || !searchQuery.trim()}
            className="bg-purple-500 hover:bg-purple-600 text-white"
          >
            Search
          </Button>
        </div>

        {/* Search results */}
        {searchResults.length > 0 && (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="max-h-48 overflow-y-auto">
              {searchResults.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
                  onClick={() => handleSelectUser(user)}
                >
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-700">
                      {user.name?.charAt(0) || user.email?.charAt(0) || "U"}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{user.name || "User"}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  <UserPlus className="h-4 w-4 text-purple-500" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selected users */}
        {selectedUsers.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map((user) => (
                <Badge
                  key={user.id}
                  variant="outline"
                  className="bg-purple-100 text-purple-700 border-purple-200 rounded-full py-1.5 pl-2 pr-1"
                >
                  <span className="flex items-center gap-1.5">
                    <User className="h-3 w-3" />
                    {user.name || user.email}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 ml-1 hover:bg-purple-200 rounded-full"
                    onClick={() => handleRemoveUser(user.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>

            <Button
              onClick={handleSendInvites}
              disabled={isSending || selectedUsers.length === 0}
              className="bg-purple-500 hover:bg-purple-600 text-white"
            >
              {isSending ? (
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" />
                  Send {selectedUsers.length} Invite{selectedUsers.length !== 1 ? "s" : ""}
                </span>
              )}
            </Button>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 pt-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">Current Invites</h3>

        {isLoading ? (
          <div className="flex justify-center p-6">
            <RefreshCw className="h-5 w-5 animate-spin text-purple-500" />
          </div>
        ) : invites.length === 0 ? (
          <div className="text-center p-6 bg-gray-50 rounded-lg">
            <p className="text-gray-500 text-sm">No invites sent yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {invites.map((invite) => (
              <div key={invite.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-700">
                    {invite.users?.name?.charAt(0) || invite.users?.email?.charAt(0) || "U"}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{invite.users?.name || "User"}</p>
                    <p className="text-xs text-gray-500">{invite.users?.email}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Invited {formatDistanceToNow(parseISO(invite.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(invite.status)}

                  {invite.status === "pending" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full"
                      onClick={() => handleCancelInvite(invite.id)}
                      disabled={isCanceling}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Also export as default
export default PlanInvitesList
