import { Suspense } from "react"
import Link from "next/link"
import { Flame, TrendingUp, Calendar, Filter } from "lucide-react"
import { HotnessLegend } from "@/components/hotness-legend"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import ImprovedHotPlansList from "@/components/improved-hot-plans-list"
import Header from "@/components/header"

export const dynamic = "force-dynamic"

export default async function TrendingPlansPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header isLoggedIn={false} />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Simple header section */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Flame className="h-6 w-6 text-[#9b7cb0]" />
              <h1 className="text-3xl font-bold text-gray-800">Trending Plans</h1>
            </div>
            <p className="text-gray-600 max-w-2xl">
              Discover the most popular and active plans based on views, engagement, and participation. Updated in
              real-time to show you what's hot right now.
            </p>
          </div>

          {/* Tabs with minimal styling */}
          <Card className="mb-10 border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-800">Explore Trending Plans</h2>
                <HotnessLegend />
              </div>
              <Tabs defaultValue="weekly" className="w-full">
                <TabsList className="grid w-full grid-cols-3 p-1 bg-gray-100">
                  <TabsTrigger
                    value="daily"
                    className="data-[state=active]:bg-[#9b7cb0] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-md"
                  >
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4" />
                      <span>Today's Hot</span>
                    </div>
                  </TabsTrigger>
                  <TabsTrigger
                    value="weekly"
                    className="data-[state=active]:bg-[#9b7cb0] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-md"
                  >
                    <div className="flex items-center gap-1.5">
                      <Flame className="h-4 w-4" />
                      <span>This Week</span>
                    </div>
                  </TabsTrigger>
                  <TabsTrigger
                    value="monthly"
                    className="data-[state=active]:bg-[#9b7cb0] data-[state=active]:text-white data-[state=active]:shadow-sm rounded-md"
                  >
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4" />
                      <span>This Month</span>
                    </div>
                  </TabsTrigger>
                </TabsList>

                {/* Filter options */}
                <div className="flex items-center justify-end gap-2 p-4 border-b border-gray-200 bg-white">
                  <Button variant="outline" size="sm" className="gap-1 text-sm border-gray-200 text-gray-600">
                    <Filter className="h-3.5 w-3.5" />
                    <span>Filter</span>
                  </Button>
                </div>

                <TabsContent value="daily" className="p-6">
                  <Suspense fallback={<LoadingSkeleton />}>
                    <ImprovedHotPlansList period="daily" limit={12} />
                  </Suspense>
                </TabsContent>

                <TabsContent value="weekly" className="p-6">
                  <Suspense fallback={<LoadingSkeleton />}>
                    <ImprovedHotPlansList period="weekly" limit={12} />
                  </Suspense>
                </TabsContent>

                <TabsContent value="monthly" className="p-6">
                  <Suspense fallback={<LoadingSkeleton />}>
                    <ImprovedHotPlansList period="monthly" limit={12} />
                  </Suspense>
                </TabsContent>
              </Tabs>
            </div>
          </Card>

          {/* Simple call to action */}
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center mb-10">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Ready to Join the Fun?</h2>
            <p className="text-gray-600 max-w-2xl mx-auto mb-6">
              Create an account to join plans, create your own events, and connect with people who share your interests.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link href="/auth/signin">
                <Button size="lg" className="bg-[#9b7cb0] hover:bg-[#8a6d9e] text-white w-full sm:w-auto">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 w-full sm:w-auto"
                >
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-6 border-t border-gray-200 bg-white">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="font-bold text-gray-800 mb-4">Hangoholics</h3>
              <p className="text-sm text-gray-600">Connect with people and discover exciting plans in your area.</p>
            </div>
            <div>
              <h4 className="font-medium text-gray-800 mb-4">Explore</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/explore" className="text-gray-600 hover:text-[#9b7cb0]">
                    Browse Plans
                  </Link>
                </li>
                <li>
                  <Link href="/explore-map" className="text-gray-600 hover:text-[#9b7cb0]">
                    Map View
                  </Link>
                </li>
                <li>
                  <Link href="/trending" className="text-gray-600 hover:text-[#9b7cb0]">
                    Hot Plans
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-800 mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about" className="text-gray-600 hover:text-[#9b7cb0]">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-gray-600 hover:text-[#9b7cb0]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-use" className="text-gray-600 hover:text-[#9b7cb0]">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-800 mb-4">Account</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/auth/signin" className="text-gray-600 hover:text-[#9b7cb0]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/auth/signup" className="text-gray-600 hover:text-[#9b7cb0]">
                    Create Account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-gray-100 text-center text-sm text-gray-600">
            &copy; {new Date().getFullYear()} Hangoholics. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {Array(6)
        .fill(0)
        .map((_, i) => (
          <div key={i} className="bg-gray-100 animate-pulse rounded-xl h-64"></div>
        ))}
    </div>
  )
}
