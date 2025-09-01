"use client"

import {
  Menu,
  User,
  Bell,
  LogOut,
  Home,
  LayoutDashboard,
  Search,
  Users,
  Flame,
  MessageSquare,
  Settings,
} from "lucide-react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import Link from "next/link"
import { useState, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useRouter, usePathname } from "next/navigation"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

interface MobileHamburgerMenuProps {
  isLoggedIn: boolean
  userProfilePic?: string | null
  username?: string | null
}

export default function MobileHamburgerMenu({ isLoggedIn, userProfilePic, username }: MobileHamburgerMenuProps) {
  const [open, setOpen] = useState(false)
  const [profilePic, setProfilePic] = useState<string | null | undefined>(userProfilePic)
  const [displayName, setDisplayName] = useState<string | null | undefined>(username)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClientComponentClient()

  // Fetch user profile on client side if needed
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (isLoggedIn && (!profilePic || !displayName)) {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          // Get user data from the users table, not profiles
          const { data: userData } = await supabase.from("users").select("*").eq("id", user.id).single()

          if (userData) {
            setProfilePic(userData.profile_picture)
            setDisplayName(userData.name || userData.username || user.email)
          } else {
            setDisplayName(user.email)
          }
        }
      }
    }

    fetchUserProfile()
  }, [isLoggedIn, profilePic, displayName, supabase])

  if (!isLoggedIn) return null

  // Updated navigation items with icons
  const navItems = [
    { name: "Home", href: "/", icon: <Home className="h-5 w-5 mr-2" /> },
    { name: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5 mr-2" /> },
    { name: "Explore", href: "/explore", icon: <Search className="h-5 w-5 mr-2" /> },
    { name: "Following", href: "/feed", icon: <Users className="h-5 w-5 mr-2" /> },
    { name: "Hot Plans", href: "/hot-plans", icon: <Flame className="h-5 w-5 mr-2" /> },
    { name: "Messages", href: "/inbox", icon: <MessageSquare className="h-5 w-5 mr-2" /> },
    { name: "Notifications", href: "/notifications", icon: <Bell className="h-5 w-5 mr-2" /> },
    { name: "Profile", href: "/profile", icon: <User className="h-5 w-5 mr-2" /> },
    { name: "Settings", href: "/settings", icon: <Settings className="h-5 w-5 mr-2" /> },
  ]

  const handleSignOut = async () => {
    if (isSigningOut) return // Prevent multiple clicks

    try {
      setIsSigningOut(true)
      setOpen(false) // Close the menu

      // Create a new Supabase client
      const supabase = createClientComponentClient()

      // Sign out from Supabase
      await supabase.auth.signOut()

      // Clear any auth-related items from storage
      if (typeof window !== "undefined") {
        // Clear localStorage
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)
          if (key && key.includes("supabase")) {
            localStorage.removeItem(key)
          }
        }

        // Clear sessionStorage
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i)
          if (key && key.includes("supabase")) {
            sessionStorage.removeItem(key)
          }
        }
      }

      // Force a complete page reload to the root path
      window.location.href = "/"
    } catch (error) {
      console.error("Error signing out:", error)
      // Even if there's an error, try to redirect
      window.location.href = "/"
    }
  }

  // Get initials from display name
  const initials = displayName
    ? displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "U"

  // Check if a path is active (including partial matches for nested routes)
  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/"
    }
    return pathname.startsWith(href)
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center p-4 bg-[#3e3446] text-white shadow-sm md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button className="flex items-center justify-center p-2 focus:outline-none focus:ring-2 focus:ring-white/50 rounded-md">
            <Menu className="h-6 w-6" />
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-3/4 bg-white shadow-xl">
          <div className="flex flex-col h-full">
            <div className="flex items-center space-x-2 p-4 border-b">
              <Avatar className="h-10 w-10">
                <AvatarImage src={profilePic || "/images/default-profile.png"} alt={displayName || "User"} />
                <AvatarFallback className="bg-[#CDB4DB] text-[#4b2d63]">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{displayName || "User"}</p>
              </div>
            </div>

            <nav className="flex flex-col gap-1 mt-4 flex-1">
              {navItems.map((item) => {
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center text-base px-4 py-3 rounded-md ${
                      active ? "bg-[#3e3446] text-white font-medium" : "text-gray-700 hover:bg-gray-100"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    {item.icon}
                    {item.name}
                    {active && <span className="ml-auto w-2 h-2 rounded-full bg-[#CDB4DB]"></span>}
                  </Link>
                )
              })}
            </nav>

            <div className="mt-auto border-t p-4">
              <button
                onClick={handleSignOut}
                disabled={isSigningOut}
                className={`flex items-center text-base px-4 py-3 w-full text-left hover:bg-gray-100 rounded-md ${
                  isSigningOut ? "text-gray-400" : "text-red-600"
                }`}
              >
                <LogOut className="h-5 w-5 mr-2" />
                {isSigningOut ? "Signing Out..." : "Sign Out"}
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Profile icon on the right side */}
      <Link href="/profile" className="flex items-center justify-center">
        <Avatar className="h-8 w-8">
          <AvatarImage src={profilePic || "/images/default-profile.png"} alt={displayName || "User"} />
          <AvatarFallback className="bg-[#CDB4DB] text-[#4b2d63]">{initials}</AvatarFallback>
        </Avatar>
      </Link>
    </div>
  )
}
