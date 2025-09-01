import { Suspense } from "react"
import Link from "next/link"
import { Flame, ChevronLeft, Info, TrendingUp, Calendar, Filter } from "lucide-react"
import { HotnessLegend } from "@/components/hotness-legend"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import type { Database } from "@/lib/database.types"
import PersistentLayout from "@/components/persistent-layout"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import ImprovedHotPlansList from "@/components/improved-hot-plans-list"

export const dynamic = "force-dynamic"

export default async function HotPlansPage() {
  let session = null
  let error = null
  let userName = null
  let userAvatar = null
  let userId = null
  let isLoggedIn = false

  try {
    // Use cookies() directly with createServerComponentClient
    const cookieStore = cookies()
    const supabase = createServerComponentClient<Database>({ cookies: () => cookieStore })
    const { data, error: sessionError } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("Error getting session:", sessionError)
      error = sessionError.message
    } else {
      session = data.session

      if (session) {
        isLoggedIn = true
        userId = session.user.id
        userName = session.user.user_metadata?.name || session.user.email?.split("@")[0]

        // Fetch user avatar
        const { data: userData } = await supabase.from("users").select("profile_picture").eq("id", userId).single()

        if (userData) {
          userAvatar = userData.profile_picture
        }
      }
      // We don't redirect non-logged in users anymore, we just show them the content
    }
  } catch (e) {
    console.error("Error in page component:", e)
    error = e instanceof Error ? e.message : "Unknown error"
  }

  return (
    <PersistentLayout userId={userId} userName={userName} userAvatar={userAvatar}>
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Header with back button */}
        <div className="flex items-center mb-2">
          <Link href="/" className="mr-2">
            <Button variant="ghost" size="sm" className="h-8 gap-1">
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Home</span>
            </Button>
          </Link>
        </div>

        {/* Hero section */}
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-6 mb-8 border border-orange-100">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-orange-100 p-2 rounded-full">
                  <Flame className="h-6 w-6 text-orange-500" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Trending Plans</h1>
              </div>
              <p className="text-gray-600 max-w-xl">
                Discover the most popular and active plans based on views, engagement, and participation. Updated in
                real-time.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1 border-orange-200 text-orange-700 hover:bg-orange-50"
              >
                <Info className="h-4 w-4" />
                <span>How It Works</span>
              </Button>
              <HotnessLegend />
            </div>
          </div>
        </div>

        {/* Tabs with improved styling */}
        <Card className="mb-8 border-orange-100">
          <Tabs defaultValue="weekly" className="w-full">
            <TabsList className="grid w-full grid-cols-3 p-1 bg-orange-50/50">
              <TabsTrigger
                value="daily"
                className="data-[state=active]:bg-white data-[state=active]:text-orange-700 data-[state=active]:shadow-sm rounded-md"
              >
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4" />
                  <span>Today's Hot</span>
                </div>
              </TabsTrigger>
              <TabsTrigger
                value="weekly"
                className="data-[state=active]:bg-white data-[state=active]:text-orange-700 data-[state=active]:shadow-sm rounded-md"
              >
                <div className="flex items-center gap-1.5">
                  <Flame className="h-4 w-4" />
                  <span>This Week</span>
                </div>
              </TabsTrigger>
              <TabsTrigger
                value="monthly"
                className="data-[state=active]:bg-white data-[state=active]:text-orange-700 data-[state=active]:shadow-sm rounded-md"
              >
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  <span>This Month</span>
                </div>
              </TabsTrigger>
            </TabsList>

            {/* Filter options */}
            <div className="flex items-center justify-end gap-2 p-3 border-b border-orange-100 bg-orange-50/30">
              <Button variant="outline" size="sm" className="gap-1 text-sm">
                <Filter className="h-3.5 w-3.5" />
                <span>Filter</span>
              </Button>
            </div>

            <TabsContent value="daily" className="p-4">
              <Suspense fallback={<LoadingSkeleton />}>
                <ImprovedHotPlansList period="daily" limit={12} isLoggedIn={isLoggedIn} />
              </Suspense>
            </TabsContent>

            <TabsContent value="weekly" className="p-4">
              <Suspense fallback={<LoadingSkeleton />}>
                <ImprovedHotPlansList period="weekly" limit={12} isLoggedIn={isLoggedIn} />
              </Suspense>
            </TabsContent>

            <TabsContent value="monthly" className="p-4">
              <Suspense fallback={<LoadingSkeleton />}>
                <ImprovedHotPlansList period="monthly" limit={12} isLoggedIn={isLoggedIn} />
              </Suspense>
            </TabsContent>
          </Tabs>
        </Card>

        {/* Show sign-up CTA only for non-logged in users */}
        {!isLoggedIn && (
          <div className="mt-8 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-100 shadow-sm">
            <div className="text-center max-w-2xl mx-auto">
              <h3 className="text-xl font-bold text-orange-800 mb-2">Want to see more trending plans?</h3>
              <p className="text-orange-600 mb-6">
                Sign up to join events, create your own plans, and connect with other people in your area.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button className="bg-orange-500 hover:bg-orange-600 text-white font-medium w-full sm:w-auto">
                  Sign up
                </Button>
                <Button
                  variant="outline"
                  className="border-orange-300 text-orange-700 hover:bg-orange-50 w-full sm:w-auto"
                >
                  Learn more
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PersistentLayout>
  )
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array(6)
        .fill(0)
        .map((_, i) => (
          <div key={i} className="bg-gray-100 animate-pulse rounded-xl h-64"></div>
        ))}
    </div>
  )
}
