import { createServerSupabaseClient } from "@/lib/supabase-server"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { UserInviteSearch } from "@/components/user-invite-search"
import { PlanInvitesList } from "@/components/plan-invites-list"
import { ArrowLeft, LockIcon, UserPlus } from "lucide-react"

export default async function InviteToPrivatePlanPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: session } = await supabase.auth.getSession()

  // Redirect to login if not authenticated
  if (!session?.session?.user) {
    redirect("/?signin=true")
  }

  const userId = session.session.user.id

  // Fetch the plan to verify ownership and visibility
  const { data: plan, error } = await supabase
    .from("plans")
    .select("id, title, user_id, visibility")
    .eq("id", params.id)
    .single()

  // Redirect if plan not found or user is not the owner
  if (error || !plan || plan.user_id !== userId) {
    redirect("/my-plans")
  }

  return (
    <div className="container max-w-3xl py-8">
      <div className="mb-6">
        <Link href={`/plan/${params.id}`} passHref>
          <Button variant="ghost" className="text-gray-500 hover:text-gray-700">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Plan
          </Button>
        </Link>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-purple-50">
          <div className="flex items-center gap-2 mb-2">
            <LockIcon className="h-5 w-5 text-purple-600" />
            <h1 className="text-2xl font-bold text-gray-800">Invite to Private Plan</h1>
          </div>
          <p className="text-gray-600">
            Your plan "{plan.title}" is private. Invite people to join using the search below.
          </p>
        </div>

        <div className="p-6">
          <div className="mb-8">
            <h2 className="text-lg font-medium text-gray-800 mb-4 flex items-center">
              <UserPlus className="h-5 w-5 mr-2 text-purple-600" />
              Search and Invite Users
            </h2>
            <UserInviteSearch planId={params.id} userId={userId} />
          </div>

          <div className="mt-8">
            <PlanInvitesList planId={params.id} userId={userId} />
          </div>
        </div>
      </div>
    </div>
  )
}
