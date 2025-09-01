"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { format } from "date-fns"
import Link from "next/link"
import { ShieldCheck, Ban, Search, ChevronRight } from "lucide-react"
import { Input } from "@/components/ui/input"

interface User {
  id: string
  name?: string
  email: string
  username?: string
  created_at: string
  is_admin?: boolean
  is_suspended?: boolean
  [key: string]: any
}

interface UsersGridProps {
  users: User[]
}

export function UsersGrid({ users }: UsersGridProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [filteredUsers, setFilteredUsers] = useState(users)

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredUsers(users)
      return
    }

    const lowercasedSearch = searchTerm.toLowerCase()
    const filtered = users.filter(
      (user) =>
        (user.name && user.name.toLowerCase().includes(lowercasedSearch)) ||
        user.email.toLowerCase().includes(lowercasedSearch) ||
        (user.username && user.username.toLowerCase().includes(lowercasedSearch)),
    )
    setFilteredUsers(filtered)
  }, [searchTerm, users])

  if (!users.length) {
    return (
      <Card className="border-none shadow-sm">
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">No users found</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-white border-none shadow-sm"
        />
      </div>

      {filteredUsers.length === 0 ? (
        <Card className="border-none shadow-sm">
          <CardContent className="p-6 text-center">
            <p className="text-gray-500">No users match your search</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((user) => (
            <Link href={`/admin/users/${user.id}`} key={user.id}>
              <Card className="border-none shadow-sm hover:shadow transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center flex-1 min-w-0">
                      <Avatar className="h-10 w-10 mr-3 flex-shrink-0">
                        <AvatarFallback className="bg-blue-100 text-blue-700">
                          {(user.name || user.email || "U").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="font-medium text-gray-900">{user.name || "N/A"}</h3>
                          {user.is_admin && (
                            <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                              <ShieldCheck className="h-3 w-3 mr-1" />
                              Admin
                            </Badge>
                          )}
                          {user.is_suspended && (
                            <Badge className="bg-red-100 text-red-800 border-red-200">
                              <Ban className="h-3 w-3 mr-1" />
                              Suspended
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 truncate">{user.email}</p>
                        {user.username && <p className="text-xs text-gray-400 truncate">@{user.username}</p>}
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0 ml-2" />
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    Joined {user.created_at ? format(new Date(user.created_at), "MMM d, yyyy") : "N/A"}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
