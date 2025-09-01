"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Search, X } from "lucide-react"
import { createClientSupabaseClient } from "@/lib/supabase"
import { useDebounce } from "@/hooks/use-debounce"

interface UserInviteSearchProps {
  onUserSelect: (user: any) => void
  selectedUsers: any[]
  onUserRemove: (userId: string) => void
}

export function UserInviteSearch({ onUserSelect, selectedUsers, onUserRemove }: UserInviteSearchProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const debouncedSearchTerm = useDebounce(searchTerm, 300)
  const supabase = createClientSupabaseClient()

  useEffect(() => {
    const searchUsers = async () => {
      if (!debouncedSearchTerm.trim()) {
        setSearchResults([])
        return
      }

      setIsLoading(true)
      try {
        const { data, error } = await supabase
          .from("users")
          .select("id, name, username, profile_picture")
          .or(
            `name.ilike.%${debouncedSearchTerm}%,username.ilike.%${debouncedSearchTerm}%,email.ilike.%${debouncedSearchTerm}%`,
          )
          .limit(5)

        if (error) throw error

        // Filter out already selected users
        const filteredResults =
          data?.filter((user) => !selectedUsers.some((selectedUser) => selectedUser.id === user.id)) || []

        setSearchResults(filteredResults)
      } catch (error) {
        console.error("Error searching users:", error)
      } finally {
        setIsLoading(false)
      }
    }

    searchUsers()
  }, [debouncedSearchTerm, selectedUsers, supabase])

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <Input
          type="text"
          placeholder="Search for users to invite..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Search Results */}
      {searchTerm && searchResults.length > 0 && (
        <div className="bg-white border rounded-md shadow-sm max-h-60 overflow-y-auto">
          <ul className="divide-y divide-gray-100">
            {searchResults.map((user) => (
              <li
                key={user.id}
                className="p-2 hover:bg-gray-50 cursor-pointer flex items-center gap-2"
                onClick={() => {
                  onUserSelect(user)
                  setSearchTerm("")
                }}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.profile_picture || ""} alt={user.name || user.username} />
                  <AvatarFallback>{(user.name || user.username || "U").charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">{user.name}</p>
                  <p className="text-xs text-gray-500">@{user.username}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Selected Users */}
      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedUsers.map((user) => (
            <Badge key={user.id} variant="secondary" className="flex items-center gap-1 py-1 pl-1 pr-2">
              <Avatar className="h-5 w-5 mr-1">
                <AvatarImage src={user.profile_picture || ""} alt={user.name || user.username} />
                <AvatarFallback className="text-[10px]">
                  {(user.name || user.username || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs">{user.name || user.username}</span>
              <button onClick={() => onUserRemove(user.id)} className="ml-1 text-gray-500 hover:text-gray-700">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
