"use client"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"
import { createClientSupabaseClient } from "@/lib/supabase"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import SignInForm from "@/components/sign-in-form"
import { MapPin, Menu } from "lucide-react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { signOutAndRedirect } from "@/utils/auth-utils"

export default function Header({
  isLoggedIn: initialIsLoggedIn,
  userName: initialUserName,
}: {
  isLoggedIn: boolean
  userName?: string
}) {
  const [isLoading, setIsLoading] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(initialIsLoggedIn)
  const [showSignInDialog, setShowSignInDialog] = useState(false)
  const [showSignUpDialog, setShowSignUpDialog] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const pathname = usePathname()
  const supabase = createClientSupabaseClient()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true)
      } else {
        setIsScrolled(false)
      }
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    // Listen for custom events
    const handleOpenSignInDialog = () => {
      setShowSignInDialog(true)
    }

    document.addEventListener("open-signin-dialog", handleOpenSignInDialog)

    return () => {
      document.removeEventListener("open-signin-dialog", handleOpenSignInDialog)
    }
  }, [])

  async function handleSignOut() {
    setIsLoading(true)
    try {
      await signOutAndRedirect()
    } catch (error) {
      console.error("Error signing out:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // Navigation items for non-logged in users
  const navItems = [
    { name: "Home", href: "/", icon: null },
    { name: "About Us", href: "/about-us", icon: null },
    { name: "Contact", href: "/contact", icon: null },
    { name: "Map View", href: "/explore-map", icon: <MapPin className="h-4 w-4" /> },
  ]

  // If user is logged in, we don't need to render this header
  // as the persistent layout will handle the header functionality
  if (initialIsLoggedIn) {
    return null
  }

  return (
    <header
      className={`py-2 fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "hero-bg bg-[#3e3446] backdrop-blur-md shadow-md" : "hero-bg bg-[#3e3446]"
      } h-16 w-full`}
    >
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-full">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center">
              <span className="text-xl font-medium text-white transition-all duration-300">Hangoholics</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-6 ml-6">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`px-3 py-2 text-base font-normal transition-colors flex items-center gap-1.5 ${
                    pathname === item.href ? "text-white" : "text-white/80 hover:text-white"
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </Link>
              ))}
            </nav>
          </div>

          {/* Mobile menu button - Using Sheet instead of Dialog */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="md:hidden text-white hover:bg-white/10 p-1 h-10 w-10">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-[#3d3641] text-white border-none w-[80%] p-0">
              <div className="flex flex-col h-full">
                <div className="flex justify-between items-center p-4 border-b border-white/10">
                  <h2 className="text-xl font-bold">Menu</h2>
                </div>

                <div className="flex-1 overflow-auto p-4">
                  <nav className="flex flex-col space-y-1 mb-6">
                    {navItems.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={`px-4 py-3 rounded-lg text-base font-medium flex items-center gap-3 transition-colors ${
                          pathname === item.href
                            ? "bg-white/20 text-white"
                            : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {item.icon || <div className="w-4 h-4" />}
                        <span>{item.name}</span>
                      </Link>
                    ))}
                  </nav>

                  <div className="border-t border-white/10 pt-4 mt-2">
                    <h3 className="text-sm font-medium text-white/60 mb-3 px-4">Account</h3>
                    <div className="space-y-2">
                      <button
                        className="w-full px-4 py-3 rounded-lg text-base font-medium flex items-center gap-3 text-white/80 hover:bg-white/10 hover:text-white"
                        onClick={() => {
                          setShowSignInDialog(true)
                        }}
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                          <polyline points="10 17 15 12 10 7" />
                          <line x1="15" y1="12" x2="3" y2="12" />
                        </svg>
                        <span>Sign In</span>
                      </button>
                      <button
                        className="w-full px-4 py-3 rounded-lg text-base font-medium flex items-center gap-3 bg-[#cdb4e0] text-black hover:bg-[#c0a6d3]"
                        onClick={() => {
                          setShowSignUpDialog(true)
                        }}
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="8.5" cy="7" r="4" />
                          <line x1="20" y1="8" x2="20" y2="14" />
                          <line x1="23" y1="11" x2="17" y2="11" />
                        </svg>
                        <span>Create Account</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Desktop Auth Buttons */}
          <div className="hidden md:flex gap-3">
            <Button
              variant="ghost"
              className="text-white hover:bg-white/10 rounded-md px-4 h-10 text-base transition-all font-normal"
              onClick={() => setShowSignInDialog(true)}
              data-signin-trigger
            >
              Sign In
            </Button>

            <Button
              className="bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-normal rounded-md px-4 h-10 text-base transition-all"
              onClick={() => setShowSignUpDialog(true)}
            >
              Start
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={showSignInDialog} onOpenChange={setShowSignInDialog}>
        <DialogContent className="bg-white border-gray-200 rounded-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-800">Welcome Back</DialogTitle>
            <DialogDescription className="text-center text-gray-500">
              Enter your credentials to access your account
            </DialogDescription>
          </DialogHeader>
          <SignInForm defaultTab="signin" />
        </DialogContent>
      </Dialog>

      <Dialog open={showSignUpDialog} onOpenChange={setShowSignUpDialog}>
        <DialogContent className="bg-white border-gray-200 rounded-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold text-gray-800">Join Hangoholics</DialogTitle>
            <DialogDescription className="text-center text-gray-500">
              Create an account to start planning and connecting
            </DialogDescription>
          </DialogHeader>
          <SignInForm defaultTab="signup" />
        </DialogContent>
      </Dialog>
    </header>
  )
}
