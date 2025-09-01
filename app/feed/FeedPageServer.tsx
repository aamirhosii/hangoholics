import GroupedFollowingFeed from "@/components/GroupedFollowingFeed"
import Header from "@/components/header"
import { Suspense } from "react"
import { createServerComponentSupabaseClient } from "@/lib/supabase"

export const metadata = {
  title: "Following Feed | Plan Dropper",
  description: "See plans from people you follow",
}

async function FeedPageServer() {
  const supabase = createServerComponentSupabaseClient()

  let session = null
  let sessionError = null

  try {
    const { data, error } = await supabase.auth.getSession()
    session = data.session
    sessionError = error
  } catch (e) {
    console.error("Error in page component:", e)
    sessionError = e instanceof Error ? e.message : "Unknown error"
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header
        isLoggedIn={!!session}
        userName={session?.user?.user_metadata?.name || session?.user?.email?.split("@")[0]}
      />

      <main className="container mx-auto px-6 py-8 flex-1">
        <Suspense fallback={<div className="flex justify-center p-10">Loading feed...</div>}>
          <GroupedFollowingFeed session={session} />
        </Suspense>
      </main>

      <footer className="py-4 border-t border-gray-200 mt-8 bg-white">
        <div className="container mx-auto px-6 text-center text-xs text-gray-500">
          &copy; {new Date().getFullYear()} Hang. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default FeedPageServer
