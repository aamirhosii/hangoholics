import { Suspense } from "react"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import { redirect } from "next/navigation"
import { Users } from "lucide-react"
import FollowingFeed from "@/components/following-feed"
import PersistentLayout from "@/components/persistent-layout"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function FeedPage() {
  const supabase = createServerSupabaseClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect("/?signin=true")
  }

  const userId = session.user.id

  // Fetch complete user profile data from the database
  const { data: userData, error: userError } = await supabase.from("users").select("*").eq("id", userId).single()

  if (userError) {
    console.error("Error fetching user data:", userError)
  }

  // Use database profile data with session data as fallback
  const userName = userData?.name || session.user.user_metadata.name || session.user.email?.split("@")[0]
  const userUsername = userData?.username || ""
  const userAvatar = userData?.profile_picture || null

  // Check if the user is following anyone
  const { count, error: followingError } = await supabase
    .from("user_follows")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", userId)

  const followingAnyone = count ? count > 0 : false

  if (followingError) {
    console.error("Error checking following status:", followingError)
  }

  return (
    <PersistentLayout userId={userId} userName={userName} userAvatar={userAvatar} userUsername={userUsername}>
      <div className="flex-1 p-6">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-gradient-to-r from-[#CDB4DB] to-[#A2D2FF] p-2 rounded-full">
              <Users className="h-6 w-6 text-[#3d3641]" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-[#3d3641]">Following Feed</h1>
              <p className="text-gray-600">See plans from people you follow</p>
            </div>
          </div>
        </div>

        {!followingAnyone && (
          <div className="mb-6 p-6 bg-gradient-to-r from-pink-50 to-purple-50 border border-pink-100 rounded-xl shadow-sm">
            <div className="flex items-start gap-4">
              <div className="bg-pink-100 p-3 rounded-full">
                <Users className="h-6 w-6 text-pink-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-[#3d3641] mb-1">You're not following anyone yet</h3>
                <p className="text-gray-600 mb-4">
                  Follow people to see their plans in this feed. You can find people to follow by exploring plans or
                  visiting profiles.
                </p>
                <Button asChild className="bg-[#CDB4DB] hover:bg-[#c0a7ce] text-[#3d3641] font-medium">
                  <Link href="/">Discover Plans</Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        <Suspense
          fallback={
            <div className="flex justify-center p-10">
              <div className="animate-spin h-8 w-8 border-4 border-pink-300 border-t-transparent rounded-full"></div>
            </div>
          }
        >
          <FollowingFeed />
        </Suspense>
      </div>
    </PersistentLayout>
  )
}
