import { Suspense } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import ClientAuthWrapper from "@/components/client-auth-wrapper"
import InboxTabs from "@/components/inbox/inbox-tabs"
import { cookies } from "next/headers"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import type { Database } from "@/lib/database.types"
import PersistentLayout from "@/components/persistent-layout"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function InboxPage() {
  let session = null
  let error = null
  let userName = null
  let userAvatar = null
  let userId = null

  try {
    // Use createServerComponentClient directly with cookies
    const supabase = createServerComponentClient<Database>({ cookies })
    const { data, error: sessionError } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("Error getting session:", sessionError)
      error = sessionError.message
    } else {
      session = data.session

      if (session) {
        userId = session.user.id
        userName = session.user.user_metadata?.name || session.user.email?.split("@")[0]

        // Fetch user avatar
        const { data: userData } = await supabase.from("users").select("profile_picture").eq("id", userId).single()

        if (userData) {
          userAvatar = userData.profile_picture
        }
      } else {
        // Redirect to home if not logged in
        redirect("/?signin=true")
      }
    }
  } catch (e) {
    console.error("Error in page component:", e)
    error = e instanceof Error ? e.message : "Unknown error"
  }

  return (
    <PersistentLayout userId={userId} userName={userName} userAvatar={userAvatar}>
      <div className="container mx-auto px-4 py-6">
        <ClientAuthWrapper
          fallback={
            <div className="p-6 bg-white dark:bg-gray-900 rounded-lg shadow-sm text-center">
              <div className="w-16 h-16 mx-auto rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8 text-purple-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-4">Please sign in to view your inbox.</p>
              <Link href="/?signin=true">
                <Button className="bg-purple-600 hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-800 text-white">
                  Sign In
                </Button>
              </Link>
            </div>
          }
        >
          {session && (
            <Suspense
              fallback={
                <div className="flex justify-center py-12">
                  <div className="animate-spin h-8 w-8 border-4 border-gray-300 border-t-gray-600 rounded-full"></div>
                </div>
              }
            >
              <InboxTabs userId={session.user.id} />
            </Suspense>
          )}
        </ClientAuthWrapper>
      </div>
    </PersistentLayout>
  )
}
