"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Settings,
  Upload,
  AlertCircle,
  Check,
  Lock,
  User,
  Mail,
  FileText,
  Users,
  Search,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  UserMinus,
  MapPin,
} from "lucide-react"
import { supabaseClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ElegantAddressInput } from "@/components/ui/elegant-address-input"
import PersistentLayout from "@/components/persistent-layout"
import { followUser, unfollowUser, getFollowCounts, checkFollowStatus } from "@/actions/follow-actions"

// Number of users to show per page
const USERS_PER_PAGE = 5

export default function ProfilePage() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [profile, setProfile] = useState({
    username: "",
    full_name: "",
    bio: "",
    avatar_url: "",
    location: "",
    email: "",
    latitude: null as number | null,
    longitude: null as number | null,
  })
  const router = useRouter()
  const supabase = supabaseClient!

  const [activeSection, setActiveSection] = useState("basic-info")
  const [activeTab, setActiveTab] = useState("followers") // 'followers' or 'following'

  // Pagination state
  const [followers, setFollowers] = useState<any[]>([])
  const [following, setFollowing] = useState<any[]>([])
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [followersPage, setFollowersPage] = useState(0)
  const [followingPage, setFollowingPage] = useState(0)
  const [followLoading, setFollowLoading] = useState(false)

  // Search state
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isFollowing, setIsFollowing] = useState(false)
  const onClose = () => {
    console.log("onClose function called")
  }

  // Add these state variables inside the component function
  const [followCounts, setFollowCounts] = useState({ followers: 0, following: 0 })
  const [followError, setFollowError] = useState("")

  // Track which users are being followed
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true)

        // Get the current session
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("Error getting session:", sessionError)
          setError(sessionError.message)
          setSession(null)
          return
        }

        if (!sessionData.session) {
          console.log("No authenticated user found")
          setSession(null)
          return
        }

        const userId = sessionData.session.user.id
        console.log("User found:", userId)
        setSession(sessionData.session)

        // Fetch user data from the users table
        const { data: userData, error: userError } = await supabase.from("users").select("*").eq("id", userId).single()

        if (userError) {
          console.error("Error fetching user data:", userError)
          setError(userError.message)
          return
        }

        console.log("User data fetched:", userData)

        // Set the profile state with the fetched data
        setProfile({
          username: userData.username || "",
          full_name: userData.name || "",
          bio: userData.bio || "",
          avatar_url: userData.profile_picture || "",
          location: userData.location || "",
          email: userData.email || sessionData.session.user.email || "",
          latitude: userData.latitude || null,
          longitude: userData.longitude || null,
        })
      } catch (e) {
        console.error("Error in fetching user data:", e)
        setError(e instanceof Error ? e.message : "Unknown error")
      } finally {
        setLoading(false)
      }
    }

    fetchUserData()
  }, [supabase])

  // Add this new useEffect after the existing ones, around line 200
  useEffect(() => {
    const fetchFollowCounts = async () => {
      if (!session?.user?.id) return

      try {
        // Get followers count
        const { count: followersCount, error: followersError } = await supabase
          .from("user_follows")
          .select("*", { count: "exact", head: true })
          .eq("following_id", session.user.id)

        if (followersError) throw followersError

        // Get following count
        const { count: followingCount, error: followingError } = await supabase
          .from("user_follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", session.user.id)

        if (followingError) throw followingError

        setFollowersCount(followersCount || 0)
        setFollowingCount(followingCount || 0)
      } catch (error) {
        console.error("Error fetching follow counts:", error)
      }
    }

    if (session?.user?.id) {
      fetchFollowCounts()
    }
  }, [session?.user?.id, supabase])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setProfile((prev) => ({ ...prev, [name]: value }))
  }

  const handleLocationChange = (value: string, lat?: number, lng?: number) => {
    setProfile((prev) => ({
      ...prev,
      location: value,
      latitude: lat || null,
      longitude: lng || null,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const userId = session?.user?.id
      if (!userId) {
        throw new Error("User ID not found")
      }

      // Update user profile including location and coordinates
      const { error: updateError } = await supabase
        .from("users")
        .update({
          username: profile.username,
          name: profile.full_name,
          bio: profile.bio,
          location: profile.location,
          latitude: profile.latitude,
          longitude: profile.longitude,
        })
        .eq("id", userId)

      if (updateError) {
        throw updateError
      }

      setSuccess("Profile updated successfully!")
    } catch (err) {
      console.error("Error updating profile:", err)
      setError(err instanceof Error ? err.message : "Failed to update profile")
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError(null)
    setSuccess(null)

    try {
      const userId = session?.user?.id
      if (!userId) {
        throw new Error("User ID not found")
      }

      // Convert the file to a data URL
      const reader = new FileReader()

      reader.onload = async (event) => {
        try {
          if (!event.target?.result) {
            throw new Error("Failed to read file")
          }

          const dataUrl = event.target.result as string

          // Update the user's profile with the data URL
          const { error: updateError } = await supabase
            .from("users")
            .update({
              profile_picture: dataUrl,
            })
            .eq("id", userId)

          if (updateError) {
            throw updateError
          }

          // Update the local state
          setProfile((prev) => ({ ...prev, avatar_url: dataUrl }))
          setSuccess("Profile picture updated successfully!")
        } catch (err) {
          console.error("Error saving profile picture:", err)
          setError(err instanceof Error ? err.message : "Failed to save profile picture")
        } finally {
          setUploading(false)
        }
      }

      reader.onerror = () => {
        setError("Failed to read file")
        setUploading(false)
      }

      // Read the file as a data URL
      reader.readAsDataURL(file)
    } catch (err) {
      console.error("Error processing avatar:", err)
      setError(err instanceof Error ? err.message : "Failed to process profile picture")
      setUploading(false)
    }
  }

  // Get user initials for avatar fallback
  const getInitials = () => {
    if (profile.full_name) {
      return profile.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .substring(0, 2)
    }
    if (profile.username) {
      return profile.username.charAt(0).toUpperCase()
    }
    return session?.user?.email?.charAt(0).toUpperCase() || "U"
  }

  // Check if current user is following a specific user
  const checkIfFollowing = async (targetUserId: string) => {
    if (!session?.user?.id) return false

    try {
      const { data, error } = await supabase
        .from("user_follows")
        .select("*")
        .eq("follower_id", session.user.id)
        .eq("following_id", targetUserId)
        .single()

      return !!data
    } catch (error) {
      console.error("Error checking if following:", error)
      return false
    }
  }

  // Fetch followers with pagination
  const fetchFollowers = async (page = 0) => {
    if (!session?.user?.id) return

    setFollowLoading(true)
    try {
      // Get total count first
      const { count, error: countError } = await supabase
        .from("user_follows")
        .select("*", { count: "exact", head: true })
        .eq("following_id", session.user.id)

      if (countError) throw countError
      setFollowersCount(count || 0)

      // Fetch paginated followers
      const { data, error } = await supabase
        .from("user_follows")
        .select("follower_id, users!user_follows_follower_id_fkey(id, username, name, profile_picture)")
        .eq("following_id", session.user.id)
        .range(page * USERS_PER_PAGE, (page + 1) * USERS_PER_PAGE - 1)
        .order("created_at", { ascending: false })

      if (error) throw error

      const followersList = data.map((item) => item.users)
      setFollowers(followersList)

      // Check which followers the current user is following back
      const followingStatusMap: Record<string, boolean> = {}

      for (const follower of followersList) {
        followingStatusMap[follower.id] = await checkIfFollowing(follower.id)
      }

      setFollowingMap((prev) => ({ ...prev, ...followingStatusMap }))
      setFollowersPage(page)
    } catch (error) {
      console.error("Error fetching followers:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch followers")
    } finally {
      setFollowLoading(false)
    }
  }

  // Fetch following with pagination
  const fetchFollowing = async (page = 0) => {
    if (!session?.user?.id) return

    setFollowLoading(true)
    try {
      // Get total count first
      const { count, error: countError } = await supabase
        .from("user_follows")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", session.user.id)

      if (countError) throw countError
      setFollowingCount(count || 0)

      // Fetch paginated following
      const { data, error } = await supabase
        .from("user_follows")
        .select("following_id, users!user_follows_following_id_fkey(id, username, name, profile_picture)")
        .eq("follower_id", session.user.id)
        .range(page * USERS_PER_PAGE, (page + 1) * USERS_PER_PAGE - 1)
        .order("created_at", { ascending: false })

      if (error) throw error

      const followingList = data.map((item) => item.users)
      setFollowing(followingList)

      // Mark all these users as being followed
      const followingStatusMap: Record<string, boolean> = {}
      for (const user of followingList) {
        followingStatusMap[user.id] = true
      }

      setFollowingMap((prev) => ({ ...prev, ...followingStatusMap }))
      setFollowingPage(page)
    } catch (error) {
      console.error("Error fetching following:", error)
      setError(error instanceof Error ? error.message : "Failed to fetch following")
    } finally {
      setFollowLoading(false)
    }
  }

  // Search users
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
        .limit(10)

      if (error) throw error

      const results = data || []
      setSearchResults(results)

      // Check follow status for each search result
      const followingStatusMap: Record<string, boolean> = {}
      for (const user of results) {
        followingStatusMap[user.id] = await checkIfFollowing(user.id)
      }

      setFollowingMap((prev) => ({ ...prev, ...followingStatusMap }))
    } catch (error) {
      console.error("Error searching users:", error)
    } finally {
      setIsSearching(false)
    }
  }

  // Handle search input change with debounce
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)

    // Debounce search
    const timeoutId = setTimeout(() => {
      searchUsers(query)
    }, 300)

    return () => clearTimeout(timeoutId)
  }

  // Load initial data when section changes
  useEffect(() => {
    if (activeSection === "followers") {
      if (activeTab === "followers") {
        fetchFollowers(0)
      } else {
        fetchFollowing(0)
      }
    }
  }, [activeSection, activeTab, session])

  // Add this effect to check follow status when the profile tab is active
  useEffect(() => {
    const checkFollow = async () => {
      if (activeTab === "profile" && profile?.user_id && session?.user?.id && session?.user?.id !== profile?.user_id) {
        try {
          setFollowLoading(true)

          // Check follow status
          const status = await checkFollowStatus(profile.user_id)
          setIsFollowing(status.isFollowing)

          // Get follow counts
          const counts = await getFollowCounts(profile.user_id)
          setFollowCounts(counts)

          setFollowError("")
        } catch (error) {
          console.error("Error checking follow status:", error)
          setFollowError("Failed to check follow status")
        } finally {
          setFollowLoading(false)
        }
      }
    }

    checkFollow()
  }, [activeTab, profile?.user_id, session?.user?.id])

  // Handle follow/unfollow for a specific user
  const handleFollowToggle = async (targetUserId: string) => {
    if (!session?.user?.id) {
      // Prompt user to sign in
      onClose()
      router.push("/?signin=true")
      return
    }

    setFollowLoading(true)
    setError("")

    try {
      const isCurrentlyFollowing = followingMap[targetUserId]

      if (isCurrentlyFollowing) {
        // Currently following, so unfollow
        const result = await unfollowUser(targetUserId, session.user.id)
        if (result.success) {
          // Update the followingMap
          setFollowingMap((prev) => ({ ...prev, [targetUserId]: false }))
          setSuccess("Successfully unfollowed user!")
        } else {
          setError(result.error || "Failed to unfollow user")
        }
      } else {
        // Not following, so follow
        const result = await followUser(targetUserId, session.user.id)
        if (result.success) {
          // Update the followingMap
          setFollowingMap((prev) => ({ ...prev, [targetUserId]: true }))
          setSuccess("Successfully followed user!")
        } else {
          setError(result.error || "Failed to follow user")
        }
      }

      // Refresh the lists to update UI
      if (activeTab === "followers") {
        fetchFollowers(followersPage)
      } else {
        fetchFollowing(followingPage)
      }
    } catch (error) {
      console.error("Error toggling follow:", error)
      setError("An unexpected error occurred")
    } finally {
      setFollowLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-purple-300 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  if (!session) {
    router.push("/")
    return null
  }

  const profileContent = (
    <div className="max-w-5xl mx-auto px-4 pb-20">
      {/* Status messages - Make them floating on mobile */}
      <div className="fixed top-16 left-4 right-4 z-50">
        {error && (
          <Alert variant="destructive" className="mb-4 border-2 border-red-200 rounded-xl shadow-lg">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-4 border-2 border-green-200 bg-green-50 rounded-xl shadow-lg">
            <Check className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-600">{success}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Header with avatar - Simplified for mobile */}
      <div className="relative mb-8 md:mb-16">
        {/* Background banner */}
        <div className="h-32 md:h-48 bg-gradient-to-r from-[#3d3641] to-[#77687f] rounded-xl"></div>

        {/* Page title */}
        <div className="absolute top-4 left-4 md:top-6 md:left-8">
          <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="h-5 w-5 md:h-6 md:w-6" />
            Profile Settings
          </h1>
        </div>
      </div>

      {/* Mobile-optimized avatar section - Centered on mobile */}
      <div className="flex flex-col items-center -mt-16 mb-8 md:mb-12">
        <div className="relative">
          <Avatar className="h-24 w-24 md:h-32 md:w-32 border-4 border-white shadow-lg">
            <AvatarImage src={profile.avatar_url || ""} alt={profile.full_name || "User"} />
            <AvatarFallback className="text-2xl md:text-3xl bg-[#CDB4DB] text-[#3d3641]">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <label
            htmlFor="avatar-upload"
            className="absolute bottom-1 right-1 bg-[#CDB4DB] text-[#3d3641] p-2 rounded-full cursor-pointer hover:bg-[#BEA5CA] transition-colors shadow-md"
          >
            <Upload className="h-4 w-4" />
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarUpload}
              disabled={uploading}
            />
          </label>
        </div>
        <div className="mt-2 text-center">
          <h2 className="text-xl font-bold">{profile.full_name || profile.username || "Your Profile"}</h2>
          <p className="text-gray-500">@{profile.username || "username"}</p>
        </div>
      </div>

      {/* Main content - Mobile-friendly form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Form sections */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Left sidebar with section navigation - Hidden on mobile, shown on desktop */}
          <div className="hidden md:block p-6 bg-gray-50 rounded-xl shadow-sm h-fit">
            <h2 className="font-medium text-gray-500 uppercase text-sm tracking-wider mb-4">Profile Information</h2>
            <div className="space-y-1">
              <div
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer ${
                  activeSection === "basic-info" ? "bg-[#CDB4DB]/30 text-[#3d3641]" : "text-gray-500 hover:bg-gray-100"
                }`}
                onClick={() => setActiveSection("basic-info")}
              >
                <User className="h-5 w-5" />
                <span className="font-medium">Basic Info</span>
              </div>
              <div
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer ${
                  activeSection === "followers" ? "bg-[#CDB4DB]/30 text-[#3d3641]" : "text-gray-500 hover:bg-gray-100"
                }`}
                onClick={() => setActiveSection("followers")}
              >
                <Users className="h-5 w-5" />
                <span className="font-medium">Followers & Following</span>
              </div>
              <div className="flex items-center gap-3 p-3 text-gray-500 hover:bg-gray-100 rounded-lg cursor-not-allowed opacity-60">
                <Lock className="h-5 w-5" />
                <span className="font-medium">Account Security</span>
              </div>
              <div className="flex items-center gap-3 p-3 text-gray-500 hover:bg-gray-100 rounded-lg cursor-not-allowed opacity-60">
                <Settings className="h-5 w-5" />
                <span className="font-medium">Preferences</span>
              </div>
            </div>
          </div>

          {/* Mobile tabs - Only visible on mobile */}
          <div className="md:hidden flex border-b border-gray-200 mb-4 overflow-x-auto hide-scrollbar">
            <button
              type="button"
              className={`py-2 px-4 font-medium text-sm whitespace-nowrap ${
                activeSection === "basic-info" ? "border-b-2 border-[#CDB4DB] text-[#3d3641]" : "text-gray-500"
              }`}
              onClick={() => setActiveSection("basic-info")}
            >
              Basic Info
            </button>
            <button
              type="button"
              className={`py-2 px-4 font-medium text-sm whitespace-nowrap ${
                activeSection === "followers" ? "border-b-2 border-[#CDB4DB] text-[#3d3641]" : "text-gray-500"
              }`}
              onClick={() => setActiveSection("followers")}
            >
              Followers & Following
            </button>
          </div>

          {/* Main form area - Full width on mobile */}
          <div className="md:col-span-2">
            <div className="max-w-2xl mx-auto md:mx-0">
              {activeSection === "basic-info" ? (
                <div className="space-y-6">
                  {/* Username field - Card style on mobile */}
                  <div className="bg-white p-5 rounded-xl shadow-sm space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <User className="h-5 w-5 text-[#CDB4DB]" />
                      <Label htmlFor="username" className="text-base font-medium">
                        Username
                      </Label>
                    </div>
                    <Input
                      id="username"
                      name="username"
                      value={profile.username}
                      onChange={handleChange}
                      className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                      placeholder="Your username"
                    />
                    <p className="text-xs text-gray-500">This is your public display name</p>
                  </div>

                  {/* Full name field */}
                  <div className="bg-white p-5 rounded-xl shadow-sm space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <User className="h-5 w-5 text-[#CDB4DB]" />
                      <Label htmlFor="full_name" className="text-base font-medium">
                        Full Name
                      </Label>
                    </div>
                    <Input
                      id="full_name"
                      name="full_name"
                      value={profile.full_name}
                      onChange={handleChange}
                      className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                      placeholder="Your full name"
                    />
                  </div>

                  {/* Email field */}
                  <div className="bg-white p-5 rounded-xl shadow-sm space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Mail className="h-5 w-5 text-[#CDB4DB]" />
                      <Label htmlFor="email" className="text-base font-medium flex items-center">
                        Email
                        <Lock className="h-4 w-4 ml-2 text-gray-400" />
                      </Label>
                    </div>
                    <Input
                      id="email"
                      name="email"
                      value={profile.email}
                      disabled
                      className="border-gray-200 bg-gray-50 text-gray-500 rounded-lg cursor-not-allowed"
                      placeholder="Your email"
                    />
                    <p className="text-xs text-gray-500">Email cannot be changed</p>
                  </div>

                  {/* Location field */}
                  <div className="bg-white p-5 rounded-xl shadow-sm space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="h-5 w-5 text-[#CDB4DB]" />
                      <Label htmlFor="location" className="text-base font-medium">
                        Location
                      </Label>
                    </div>
                    <ElegantAddressInput
                      id="location"
                      label=""
                      value={profile.location}
                      onChange={handleLocationChange}
                      placeholder="Your location"
                      className="w-full"
                    />
                    <p className="text-xs text-gray-500">
                      Your location helps us show you plans nearby. Only Canadian addresses are supported.
                    </p>
                  </div>

                  {/* Bio field */}
                  <div className="bg-white p-5 rounded-xl shadow-sm space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="h-5 w-5 text-[#CDB4DB]" />
                      <Label htmlFor="bio" className="text-base font-medium">
                        Bio
                      </Label>
                    </div>
                    <Textarea
                      id="bio"
                      name="bio"
                      value={profile.bio}
                      onChange={handleChange}
                      className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg min-h-[120px]"
                      placeholder="Tell us about yourself"
                    />
                  </div>

                  {/* Submit button - Sticky on mobile */}
                  <div className="fixed bottom-4 inset-x-4 z-40 md:static md:z-auto md:mt-6">
                    <Button
                      type="submit"
                      disabled={saving}
                      className="w-full md:w-auto bg-[#CDB4DB] hover:bg-[#BEA5CA] text-[#3d3641] rounded-lg px-6 py-3 shadow-lg"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold mb-4">Followers & Following</h2>

                  {/* Tabs for followers/following */}
                  <div className="flex border-b border-gray-200">
                    <button
                      type="button"
                      className={`py-2 px-4 font-medium text-sm ${
                        activeTab === "followers"
                          ? "border-b-2 border-[#CDB4DB] text-[#3d3641]"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                      onClick={() => setActiveTab("followers")}
                    >
                      Followers ({followersCount})
                    </button>
                    <button
                      type="button"
                      className={`py-2 px-4 font-medium text-sm ${
                        activeTab === "following"
                          ? "border-b-2 border-[#CDB4DB] text-[#3d3641]"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                      onClick={() => setActiveTab("following")}
                    >
                      Following ({followingCount})
                    </button>
                  </div>

                  {/* Search bar */}
                  <div className="relative mb-4">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-4 w-4 text-gray-400" />
                    </div>
                    <Input
                      type="text"
                      placeholder="Search users by username or email..."
                      className="pl-10 border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                      value={searchQuery}
                      onChange={handleSearchChange}
                    />
                  </div>

                  {/* Search results */}
                  {searchQuery && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 mb-3">Search Results</h3>
                      {isSearching ? (
                        <div className="flex justify-center py-4">
                          <div className="animate-spin h-5 w-5 border-2 border-[#CDB4DB] border-t-transparent rounded-full"></div>
                        </div>
                      ) : searchResults.length === 0 ? (
                        <div className="bg-gray-50 rounded-lg p-6 text-center text-gray-500">
                          No users found matching "{searchQuery}"
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {searchResults.map((user) => (
                            <div key={user.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={user.profile_picture || ""} alt={user.name || user.username} />
                                <AvatarFallback className="bg-[#CDB4DB] text-[#3d3641]">
                                  {(user.name || user.username || "U").charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="font-medium">{user.name || "User"}</div>
                                <div className="text-sm text-gray-500">@{user.username || "username"}</div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                onClick={() => handleFollowToggle(user.id)}
                                disabled={followLoading}
                              >
                                {followLoading ? (
                                  <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                                ) : (
                                  <>
                                    {followingMap[user.id] ? (
                                      <>
                                        <UserMinus className="h-3 w-3 mr-1" />
                                        Unfollow
                                      </>
                                    ) : (
                                      <>
                                        <UserPlus className="h-3 w-3 mr-1" />
                                        Follow
                                      </>
                                    )}
                                  </>
                                )}
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* User lists with pagination */}
                  {!searchQuery && (
                    <div>
                      {activeTab === "followers" ? (
                        // Followers list
                        <div>
                          {followers.length === 0 && followersCount === 0 ? (
                            <div className="bg-gray-50 rounded-lg p-6 text-center text-gray-500">
                              You don't have any followers yet.
                            </div>
                          ) : (
                            <>
                              <div className="space-y-3 mb-4">
                                {followers.map((follower) => (
                                  <div key={follower.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <Avatar className="h-10 w-10">
                                      <AvatarImage
                                        src={follower.profile_picture || ""}
                                        alt={follower.name || follower.username}
                                      />
                                      <AvatarFallback className="bg-[#CDB4DB] text-[#3d3641]">
                                        {(follower.name || follower.username || "U").charAt(0).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                      <div className="font-medium">{follower.name || "User"}</div>
                                      <div className="text-sm text-gray-500">@{follower.username || "username"}</div>
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="text-xs border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                      onClick={() => handleFollowToggle(follower.id)}
                                      disabled={followLoading}
                                    >
                                      {followLoading ? (
                                        <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                                      ) : (
                                        <>
                                          {followingMap[follower.id] ? (
                                            <>
                                              <UserMinus className="h-3 w-3 mr-1" />
                                              Unfollow
                                            </>
                                          ) : (
                                            <>
                                              <UserPlus className="h-3 w-3 mr-1" />
                                              Follow Back
                                            </>
                                          )}
                                        </>
                                      )}
                                    </Button>
                                  </div>
                                ))}
                              </div>

                              {/* Pagination controls */}
                              {followersCount > USERS_PER_PAGE && (
                                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                                  <div className="text-sm text-gray-500">
                                    Showing {followersPage * USERS_PER_PAGE + 1}-
                                    {Math.min((followersPage + 1) * USERS_PER_PAGE, followersCount)} of {followersCount}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => fetchFollowers(followersPage - 1)}
                                      disabled={followersPage === 0}
                                      className="border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                    >
                                      <ChevronLeft className="h-4 w-4" />
                                      Previous
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => fetchFollowers(followersPage + 1)}
                                      disabled={(followersPage + 1) * USERS_PER_PAGE >= followersCount}
                                      className="border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                    >
                                      Next
                                      <ChevronRight className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      ) : (
                        // Following list
                        <div>
                          {following.length === 0 && followingCount === 0 ? (
                            <div className="bg-gray-50 rounded-lg p-6 text-center text-gray-500">
                              You're not following anyone yet.
                            </div>
                          ) : (
                            <>
                              <div className="space-y-3 mb-4">
                                {following.map((followedUser) => (
                                  <div
                                    key={followedUser.id}
                                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                                  >
                                    <Avatar className="h-10 w-10">
                                      <AvatarImage
                                        src={followedUser.profile_picture || ""}
                                        alt={followedUser.name || followedUser.username}
                                      />
                                      <AvatarFallback className="bg-[#CDB4DB] text-[#3d3641]">
                                        {(followedUser.name || followedUser.username || "U").charAt(0).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                      <div className="font-medium">{followedUser.name || "User"}</div>
                                      <div className="text-sm text-gray-500">
                                        @{followedUser.username || "username"}
                                      </div>
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="text-xs border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                      onClick={() => handleFollowToggle(followedUser.id)}
                                      disabled={followLoading}
                                    >
                                      {followLoading ? (
                                        <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                                      ) : (
                                        <>
                                          <UserMinus className="h-3 w-3 mr-1" />
                                          Unfollow
                                        </>
                                      )}
                                    </Button>
                                  </div>
                                ))}
                              </div>

                              {/* Pagination controls */}
                              {followingCount > USERS_PER_PAGE && (
                                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                                  <div className="text-sm text-gray-500">
                                    Showing {followingPage * USERS_PER_PAGE + 1}-
                                    {Math.min((followingPage + 1) * USERS_PER_PAGE, followingCount)} of {followingCount}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => fetchFollowing(followingPage - 1)}
                                      disabled={followingPage === 0}
                                      className="border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                    >
                                      <ChevronLeft className="h-4 w-4" />
                                      Previous
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => fetchFollowing(followingPage + 1)}
                                      disabled={(followingPage + 1) * USERS_PER_PAGE >= followingCount}
                                      className="border-[#CDB4DB] text-[#3d3641] hover:bg-[#CDB4DB]/10"
                                    >
                                      Next
                                      <ChevronRight className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  )

  return (
    <PersistentLayout
      userId={session.user.id}
      userName={profile.full_name || profile.username || session?.user?.email?.split("@")[0]}
      userAvatar={profile.avatar_url}
    >
      {profileContent}
    </PersistentLayout>
  )
}
