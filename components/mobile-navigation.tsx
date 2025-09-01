"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search, PlusCircle, MessageSquare, User, LayoutDashboard, LogOut } from "lucide-react"
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

export default function MobileNavigation({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  const pathname = usePathname()
  const [isVisible, setIsVisible] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [isSigningOut, setIsSigningOut] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY

      // Hide on scroll down, show on scroll up
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false)
      } else {
        setIsVisible(true)
      }

      setLastScrollY(currentScrollY)
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [lastScrollY])

  // Don't render if user is not logged in
  if (!isLoggedIn) return null

  // Don't show mobile navigation on certain pages
  if (pathname?.includes("/admin") || pathname?.includes("/auth/")) {
    return null
  }

  const handleSignOut = async () => {
    if (isSigningOut) return // Prevent multiple clicks

    try {
      setIsSigningOut(true)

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

  // Updated to match desktop sidebar options
  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { name: "Explore", href: "/explore", icon: <Search className="h-5 w-5" /> },
    { name: "Inbox", href: "/inbox", icon: <MessageSquare className="h-5 w-5" /> },
    { name: "Profile", href: "/profile", icon: <User className="h-5 w-5" /> },
    { name: "Add Plan", href: "/add-plan", icon: <PlusCircle className="h-6 w-6" /> },
  ]

  return (
    <div
      className={`md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 transition-transform duration-300 ${
        isVisible ? "translate-y-0" : "translate-y-full"
      } pb-safe`}
    >
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href))

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center w-full h-full ${
                isActive ? "text-[#3e3446]" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <div
                className={`${item.name === "Add Plan" ? "-mt-6 bg-[#3e3446] text-white p-3 rounded-full shadow-lg" : ""}`}
              >
                {item.icon}
              </div>
              <span className="text-xs mt-1">{item.name}</span>
            </Link>
          )
        })}
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className={`flex flex-col items-center justify-center w-full h-full ${
            isSigningOut ? "text-gray-400" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <div>
            <LogOut className="h-5 w-5" />
          </div>
          <span className="text-xs mt-1">{isSigningOut ? "Signing Out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  )
}
