import "./globals.css"
import "./explore-map/mobile-fixes.css"
import "./fix-image-loading.css"
import "./image-fixes.css"
import "./mobile-styles.css"
import type React from "react"
import type { Metadata } from "next"
import { Playfair_Display, Source_Sans_3, Lora } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import OnboardingTour from "@/components/onboarding-tour"
import PlanFormDialog from "@/components/plan-form-dialog"
import ErrorBoundary from "@/components/error-boundary"
import MobileHamburgerMenu from "@/components/mobile-hamburger-menu"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"

// Playfair Display - an elegant serif font for headings
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
})

// Source Sans 3 - a clean, versatile sans-serif for UI and body text
const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
})

// Lora - a well-balanced contemporary serif with moderate contrast
const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Hang",
  description: "Drop your plans and connect with others",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://example.com"),
    generator: 'v0.app'
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Check if user is logged in
  const supabase = createServerComponentClient({ cookies })
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const isLoggedIn = !!session?.user

  // Get user profile if logged in
  let userProfile = null
  if (isLoggedIn && session?.user?.id) {
    // Fetch the complete profile data from users table
    const { data: profile } = await supabase.from("users").select("*").eq("id", session.user.id).single()

    userProfile = profile

    console.log("User profile fetched:", userProfile) // Debug log
  }

  return (
    <html lang="en" className="h-full">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="theme-color" content="#3e3446" />
      </head>
      <body
        className={`${playfair.variable} ${sourceSans.variable} ${lora.variable} font-sans overflow-x-hidden w-full max-w-full h-full m-0 p-0 bg-white`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <ErrorBoundary>
            <div className="min-h-screen flex flex-col bg-white pt-16 md:pt-0">
              <MobileHamburgerMenu
                isLoggedIn={isLoggedIn}
                userProfilePic={userProfile?.profile_picture}
                username={userProfile?.name || userProfile?.username || session?.user?.email}
              />
              {children}
            </div>
          </ErrorBoundary>
        </ThemeProvider>
        {/* Add the onboarding tour */}
        <OnboardingTour />
        {/* Global Plan Form Dialog */}
        <PlanFormDialog />
      </body>
    </html>
  )
}
