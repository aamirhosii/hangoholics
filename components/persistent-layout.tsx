"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import {
  Compass,
  TrendingUp,
  Users,
  Home,
  MessageSquare,
  Bell,
  Settings,
  User,
  Search,
  Plus,
  LogOut,
  LayoutDashboard,
} from "lucide-react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { motion } from "framer-motion"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import CreatePrivatePlanButton from "./create-private-plan-button"

export default function PersistentLayout({
  children,
  userId,
  userName,
  userAvatar,
  userUsername,
}: {
  children: React.ReactNode
  userId: string
  userName: string
  userAvatar?: string | null
  userUsername?: string | null
}) {
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [userProfile, setUserProfile] = useState<any>(null)
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClientSupabaseClient()
  const [searchTerm, setSearchTerm] = useState("")
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [showPlanFormDialog, setShowPlanFormDialog] = useState(false)

  useEffect(() => {
    async function fetchData() {
      try {
        // Get user profile data
        if (userId) {
          const { data: userData, error: userError } = await supabase
            .from("users")
            .select("*")
            .eq("id", userId)
            .single()

          if (!userError && userData) {
            setUserProfile(userData)
          } else {
            console.error("Error fetching user data:", userError)
          }
        }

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

        // Get following count
        const { count: followingData } = await supabase
          .from("user_follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", userId)

        setFollowingCount(followingData || 0)
      } catch (error) {
        console.error("Error fetching data:", error)
      }
    }

    if (userId) {
      fetchData()
    }

    // Listen for custom events
    const handleOpenPlanForm = () => {
      setShowPlanFormDialog(true)
    }

    document.addEventListener("open-plan-form", handleOpenPlanForm)

    return () => {
      document.removeEventListener("open-plan-form", handleOpenPlanForm)
    }
  }, [userId, supabase])

  // Navigation items for the dashboard
  const navigationItems = [
    { name: "Home", href: "/", icon: <Home className="h-5 w-5" /> },
    { name: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { name: "Explore", href: "/explore", icon: <Compass className="h-5 w-5" /> },
    { name: "Following", href: "/feed", icon: <Users className="h-5 w-5" /> },
    { name: "Hot Plans", href: "/hot-plans", icon: <TrendingUp className="h-5 w-5" /> },
  ]

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, username, name, profile_picture")
        .or(`username.ilike.%${query}%,email.ilike.%${query}%,name.ilike.%${query}%`)
        .limit(5)

      if (error) throw error

      setSearchResults(data || [])
    } catch (error) {
      console.error("Error searching users:", error)
    } finally {
      setIsSearching(false)
    }
  }

  // Handle search input change with debounce
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchTerm(query)

    // Debounce search
    const timeoutId = setTimeout(() => {
      searchUsers(query)
    }, 300)

    return () => clearTimeout(timeoutId)
  }

  async function handleSignOut() {
    try {
      await supabase.auth.signOut()
      window.location.href = "/"
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  // Get the profile picture from either the fetched profile or the passed prop
  const profilePicture = userProfile?.profile_picture || userAvatar || null

  // Get the full name from either the fetched profile or the passed prop
  const fullName = userProfile?.name || userName || "User"

  // Get the username from either the fetched profile or the passed prop
  const username = userProfile?.username || userUsername || null

  return (
    <div className="bg-gray-50 min-h-screen flex flex-col">
      {/* Top header - ultra simplified with just logo, search and add plan button */}
      <header className="bg-white border-b border-gray-200 py-2 px-4 sticky top-0 z-10 hidden lg:block">
        <div className="container mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold text-[#9b7cb0]">Hangoholics</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="relative max-w-md w-64">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400">
                <Search className="h-4 w-4" />
              </div>
              <Input
                type="text"
                placeholder="Search for people..."
                className="w-full pl-10 pr-4 py-2 rounded-full text-sm focus:outline-none focus:ring-2 transition-all bg-gray-100 border-gray-200 text-gray-800 focus:ring-[#9b7cb0]/30 focus:border-[#9b7cb0]"
                value={searchTerm}
                onChange={handleSearchChange}
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 mt-2 w-full bg-white border border-gray-200 rounded-md shadow-lg z-10">
                  <ul className="py-1">
                    {searchResults.map((user) => (
                      <li
                        key={user.id}
                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2 transition-colors"
                        onClick={() => {
                          router.push(`/profile/${user.id}`)
                          setSearchTerm("")
                          setSearchResults([])
                        }}
                      >
                        <Avatar className="h-8 w-8 border border-gray-200">
                          <AvatarImage src={user.profile_picture || null} alt={user.name || user.username} />
                          <AvatarFallback className="bg-gray-100 text-gray-600 text-xs">
                            {(user.name || user.username || "U").charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <span className="font-medium text-gray-800">{user.name}</span>{" "}
                          <span className="text-gray-500 text-sm">@{user.username}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="default"
                size="sm"
                className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium px-5 py-2 transition-all flex items-center gap-2"
                onClick={() => {
                  console.log("Add a Plan button clicked")
                  // Dispatch the custom event to open the plan form
                  document.dispatchEvent(new CustomEvent("open-plan-form"))
                }}
              >
                <Plus className="h-4 w-4" />
                Add a Plan
              </Button>

              <CreatePrivatePlanButton />
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        <motion.div
          className="lg:w-64 hidden lg:block sticky top-[57px] h-[calc(100vh-57px)]"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="bg-white border-none shadow-sm h-full rounded-none">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-6 p-2 mt-4">
                <Avatar className="h-10 w-10 border-2 border-gray-200">
                  <AvatarImage src={profilePicture || null} alt={fullName} />
                  <AvatarFallback className="bg-[#9b7cb0] text-white">
                    {fullName ? fullName.charAt(0).toUpperCase() : "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-gray-900">{fullName}</p>
                  <p className="text-xs text-gray-500">
                    {username ? `@${username}` : `@${fullName.toLowerCase().split(" ")[0]}`}
                  </p>
                </div>
              </div>

              <nav className="space-y-1">
                {navigationItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      pathname === item.href ? "bg-[#f0e6f5] text-[#9b7cb0]" : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {item.icon}
                    <span>{item.name}</span>
                  </Link>
                ))}
              </nav>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-3">
                  Communication
                </h3>
                <nav className="space-y-1">
                  <Link
                    href="/inbox"
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare className="h-5 w-5" />
                      <span>Messages</span>
                    </div>
                    {unreadMessages > 0 && <Badge className="bg-[#9b7cb0]">{unreadMessages}</Badge>}
                  </Link>
                  <Link
                    href="/notifications"
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Bell className="h-5 w-5" />
                      <span>Notifications</span>
                    </div>
                    {unreadNotifications > 0 && <Badge className="bg-[#9b7cb0]">{unreadNotifications}</Badge>}
                  </Link>
                </nav>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <nav className="space-y-1">
                  <Link
                    href="/profile"
                    className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <User className="h-5 w-5" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    href="/settings"
                    className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <Settings className="h-5 w-5" />
                    <span>Settings</span>
                  </Link>
                  <button
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-5 w-5" />
                    <span>Sign Out</span>
                  </button>
                </nav>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Mobile menu button is now handled by MobileNavigation component */}

        {/* Main content area */}
        <div className="flex-1 p-4 md:p-6">{children}</div>
      </div>
    </div>
  )
}
