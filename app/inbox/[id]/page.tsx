import Header from "@/components/header"
import { MessageSquare } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import ClientAuthWrapper from "@/components/client-auth-wrapper"
import SimpleConversation from "@/components/inbox/simple-conversation"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import type { Database } from "@/lib/database.types"

export const dynamic = "force-dynamic"

export default async function ConversationPage({ params }: { params: { id: string } }) {
  const { id } = params || {}
  let session = null
  let userId = null

  try {
    // Use createServerComponentClient with cookies
    const supabase = createServerComponentClient<Database>({ cookies })
    const { data } = await supabase.auth.getSession()
    session = data.session
    userId = session?.user?.id
  } catch (e) {
    console.error("Error in page component:", e)
  }

  const conversationId = id

  const authFallback = (
    <div className="p-6 bg-white dark:bg-gray-900 rounded-xl border-2 border-gray-100 dark:border-gray-800 shadow-sm text-center">
      <p className="text-gray-600 dark:text-gray-300 mb-4">Please sign in to view this conversation.</p>
      <Link href="/?signin=true">
        <Button className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-700 dark:hover:bg-indigo-800 text-white rounded-full">
          Sign In
        </Button>
      </Link>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <Header
        isLoggedIn={!!session}
        userName={session?.user?.user_metadata?.name || session?.user?.email?.split("@")[0]}
      />

      <main className="container mx-auto px-4 sm:px-6 py-8 flex-1">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <MessageSquare className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Conversation</h1>
          </div>

          <ClientAuthWrapper fallback={authFallback}>
            {userId && <SimpleConversation userId={userId} conversationId={conversationId} />}
          </ClientAuthWrapper>
        </div>
      </main>

      <footer className="py-4 border-t border-gray-200 dark:border-gray-800 mt-auto bg-white dark:bg-gray-900">
        <div className="container mx-auto px-6 text-center text-sm text-gray-500 dark:text-gray-400">
          &copy; {new Date().getFullYear()} Plan Dropper. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
