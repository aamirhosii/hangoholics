"use client"

import { useState, useEffect, type ReactNode } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import Cookies from "js-cookie"
import { LogOut, Home, Users, CheckSquare, Menu, Bell, Settings, BarChart3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Suspense } from "react"

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  // Check if we're on mobile and if user is logged in
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener("resize", checkMobile)

    // Check if user is logged in
    const adminSession = Cookies.get("admin_session")
    setIsLoggedIn(!!adminSession)

    // Fetch pending count (mock for now)
    setPendingCount(5)

    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  // Check if current path is login page
  const isLoginPage = pathname === "/admin/login"

  // If it's the login page, just render the children without the navigation
  if (isLoginPage || !isLoggedIn) {
    return <>{children}</>
  }

  const navItems = [
    { name: "Dashboard", href: "/admin/dashboard", icon: Home },
    { name: "Users", href: "/admin/users", icon: Users },
    { name: "Approvals", href: "/admin/approvals", icon: CheckSquare, badge: pendingCount },
    { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ]

  const handleLogout = () => {
    // Remove the admin session cookie
    Cookies.remove("admin_session")
    // Redirect to login page
    router.push("/admin/login")
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop Header - Hidden on mobile */}
      <Suspense fallback={<div>Loading...</div>}>
        <header className="bg-white shadow hidden md:block">
          <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
            <h1 className="text-xl font-bold text-gray-900">Plan Dropper Admin</h1>
            <nav className="flex items-center space-x-4">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-gray-600 hover:text-gray-900 flex items-center gap-1 px-3 py-2 rounded-md",
                    pathname === item.href && "bg-gray-100 text-gray-900",
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                  {item.badge && item.badge > 0 && <Badge className="ml-1 bg-red-500 text-white">{item.badge}</Badge>}
                </Link>
              ))}
              <Button
                variant="ghost"
                className="flex items-center text-gray-600 hover:text-gray-900"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-1" />
                Logout
              </Button>
            </nav>
          </div>
        </header>
      </Suspense>

      {/* Mobile Header - Only visible on mobile */}
      <Suspense fallback={<div>Loading...</div>}>
        <header className="bg-white shadow md:hidden sticky top-0 z-30 px-4 py-3 flex justify-between items-center w-full">
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8 bg-purple-100">
              <AvatarFallback className="text-purple-700 text-sm">AD</AvatarFallback>
            </Avatar>
            <h1 className="text-lg font-bold text-gray-900">Admin</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="text-gray-500" onClick={() => router.push("/admin/search")}>
              <span className="sr-only">Search</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-gray-500"
              onClick={() => router.push("/admin/notifications")}
            >
              <span className="sr-only">Notifications</span>
              <div className="relative">
                <Bell className="h-5 w-5" />
                {pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                    {pendingCount}
                  </span>
                )}
              </div>
            </Button>
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-gray-500">
                  <span className="sr-only">Open menu</span>
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[80%] sm:w-[350px] pt-10">
                <div className="flex flex-col h-full">
                  <div className="px-4 py-6 border-b">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 bg-purple-100">
                        <AvatarFallback className="text-purple-700">AD</AvatarFallback>
                      </Avatar>
                      <div>
                        <h2 className="font-semibold">Admin User</h2>
                        <p className="text-sm text-gray-500">admin@example.com</p>
                      </div>
                    </div>
                  </div>
                  <nav className="flex flex-col space-y-1 mt-6">
                    {navItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center justify-between px-4 py-3 text-base font-medium rounded-lg",
                          pathname === item.href
                            ? "bg-purple-50 text-purple-700"
                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                        )}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <div className="flex items-center gap-3">
                          <item.icon className="h-5 w-5" />
                          {item.name}
                        </div>
                        {item.badge && item.badge > 0 && <Badge className="bg-red-500 text-white">{item.badge}</Badge>}
                      </Link>
                    ))}
                    <button
                      className="flex items-center gap-3 px-4 py-3 text-base font-medium rounded-lg text-red-600 hover:bg-red-50 mt-4"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        handleLogout()
                      }}
                    >
                      <LogOut className="h-5 w-5" />
                      Logout
                    </button>
                  </nav>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </Suspense>

      {/* Main Content */}
      <main className="pb-20 md:pb-0 md:max-w-7xl mx-auto md:py-6 px-4 md:px-6 lg:px-8 w-full">{children}</main>

      {/* Mobile Bottom Navigation - Only visible on mobile */}
      <Suspense fallback={<div>Loading...</div>}>
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-30">
          <div className="flex justify-around">
            {navItems.slice(0, 5).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center py-2 px-3 text-xs",
                  pathname === item.href ? "text-purple-700" : "text-gray-500",
                )}
              >
                <div className="relative">
                  <item.icon className="h-6 w-6 mb-1" />
                  {item.badge && item.badge > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </div>
                {item.name}
              </Link>
            ))}
          </div>
        </nav>
      </Suspense>
    </div>
  )
}
