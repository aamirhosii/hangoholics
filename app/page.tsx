import { Suspense } from "react"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import Header from "@/components/header"
import HeroSection from "@/components/hero-section"
import ExperienceSection from "@/components/experience-section"
import HotPlansSection from "@/components/hot-plans-section"
import PlanFeed from "@/components/plan-feed"
import LoggedInDashboard from "@/components/logged-in-dashboard"
import PersistentLayout from "@/components/persistent-layout"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Map, Clock } from "lucide-react"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function Home(props) {
  const searchParams = props.searchParams || {}
  const showAuthError = searchParams.auth_error === "true"

  // Get server supabase instance to check auth status
  const supabase = createServerSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const isLoggedIn = !!session

  // If user is logged in, fetch some personalized data
  let userName = ""
  let userAvatar = null
  let userUsername = null

  if (isLoggedIn) {
    const userId = session?.user?.id

    // Fetch user profile data
    const { data: userData, error: userError } = await supabase.from("users").select("*").eq("id", userId).single()

    if (userError) {
      console.error("Error fetching user data:", userError)
    }

    // Use database profile data with session data as fallback
    userName = userData?.name || session.user.user_metadata.name || session.user.email?.split("@")[0]
    userUsername = userData?.username || ""
    userAvatar = userData?.profile_picture || null
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header isLoggedIn={isLoggedIn} userName={userName} />

      <main className="flex-1">
        {isLoggedIn ? (
          // LOGGED IN EXPERIENCE - Dashboard style with persistent layout
          <PersistentLayout
            userId={session?.user?.id}
            userName={userName}
            userAvatar={userAvatar}
            userUsername={userUsername}
          >
            <LoggedInDashboard userId={session?.user?.id} userName={userName} userAvatar={userAvatar} />
          </PersistentLayout>
        ) : (
          // LOGGED OUT EXPERIENCE - Marketing site
          <>
            <div className="hero-bg pb-0 pt-0 h-[calc(100vh-4rem)] mt-16">
              <div className="container mx-auto px-4 md:px-6 w-full h-full">
                <div className="flex flex-col items-center h-full">
                  {showAuthError && (
                    <div className="w-full max-w-6xl mx-auto mb-8 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600">
                      There was an authentication error. Please sign in again.
                    </div>
                  )}

                  <HeroSection />
                </div>
              </div>
            </div>

            <div className="bg-[#f8f5fb] py-8 md:py-16">
              <div className="container mx-auto px-4 md:px-6 w-full">
                <div className="w-full max-w-7xl mx-auto">
                  {/* Trending Plans Section - Now more prominent */}
                  <div className="mb-8 md:mb-16">
                    <HotPlansSection initialWeeklyPlans={[]} initialDailyPlans={[]} initialMonthlyPlans={[]} />
                  </div>

                  {/* Explore Options Section - Improved Design */}
                  <div className="mb-8 md:mb-16">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="h-8 w-1 bg-hero-purple rounded-full"></div>
                      <h2 className="text-xl md:text-2xl font-bold text-hero-purple">Discover Plans</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                      <Link href="/pastplans">
                        <div className="bg-white rounded-xl p-4 md:p-6 border-2 border-hero-purple/20 shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 cursor-pointer h-full group">
                          <div className="flex items-start gap-3 md:gap-4">
                            <div className="bg-hero-purple rounded-full p-2 md:p-3 text-white flex-shrink-0">
                              <Clock className="h-5 w-5 md:h-6 md:w-6" />
                            </div>
                            <div>
                              <h3 className="text-lg md:text-xl font-bold text-hero-purple mb-2">Browse Past Plans</h3>
                              <p className="text-sm md:text-base text-gray-600 mb-4">
                                Discover events that have already happened. See what you missed and get inspired for
                                future plans.
                              </p>
                              <Button className="bg-white border-2 border-hero-purple text-hero-purple hover:bg-hero-purple hover:text-white transition-all duration-300 text-sm md:text-base">
                                View Past Plans <ArrowRight className="ml-2 h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="absolute bottom-0 left-0 w-full h-1 bg-hero-purple transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-b-xl"></div>
                        </div>
                      </Link>

                      <Link href="/explore-map">
                        <div className="bg-white rounded-xl p-4 md:p-6 border-2 border-hero-purple/20 shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 cursor-pointer h-full group">
                          <div className="flex items-start gap-3 md:gap-4">
                            <div className="bg-hero-purple rounded-full p-2 md:p-3 text-white flex-shrink-0">
                              <Map className="h-5 w-5 md:h-6 md:w-6" />
                            </div>
                            <div>
                              <h3 className="text-lg md:text-xl font-bold text-hero-purple mb-2">Map View</h3>
                              <p className="text-sm md:text-base text-gray-600 mb-4">
                                Find plans near you with our interactive map. See what's happening in your area.
                              </p>
                              <Button className="bg-white border-2 border-hero-purple text-hero-purple hover:bg-hero-purple hover:text-white transition-all duration-300 text-sm md:text-base">
                                Open Map <ArrowRight className="ml-2 h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="absolute bottom-0 left-0 w-full h-1 bg-hero-purple transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-b-xl"></div>
                        </div>
                      </Link>
                    </div>
                  </div>

                  <Suspense
                    fallback={
                      <div className="flex justify-center p-6 md:p-10 bg-white rounded-lg border border-gray-200 shadow-sm">
                        <div className="animate-spin h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full"></div>
                      </div>
                    }
                  >
                    <PlanFeed />
                  </Suspense>

                  <div className="mt-8 md:mt-16">
                    <ExperienceSection />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="py-6 border-t border-[#3d3641]/20 bg-[#3d3641] text-white">
        <div className="container mx-auto px-4 md:px-6 w-full">
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            <div>
              <h3 className="font-bold text-white mb-4">Hangoholics</h3>
              <p className="text-sm text-white/70">Connect with people and discover exciting plans in your area.</p>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">Explore</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/pastplans" className="text-white/70 hover:text-white">
                    Past Plans
                  </Link>
                </li>
                <li>
                  <Link href="/explore-map" className="text-white/70 hover:text-white">
                    Map View
                  </Link>
                </li>
                <li>
                  <Link href="/hot-plans" className="text-white/70 hover:text-white">
                    Hot Plans
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about" className="text-white/70 hover:text-white">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-white/70 hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-use" className="text-white/70 hover:text-white">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">Account</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/auth/signin" className="text-white/70 hover:text-white">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/auth/signup" className="text-white/70 hover:text-white">
                    Create Account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-[#4d4651] text-center text-sm text-white/70">
            &copy; {new Date().getFullYear()} Hangoholics. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
