import { createServerSupabaseClient } from "@/lib/supabase-server"
import { notFound, redirect } from "next/navigation"
import { cookies } from "next/headers"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { ArrowLeft, ShieldCheck, Ban } from "lucide-react"
import UserDetailActions from "@/components/admin/user-detail-actions"

export default async function AdminUserDetailPage({ params }: { params: { id: string } }) {
  // Check if admin is logged in
  const adminSession = cookies().get("admin_session")
  if (!adminSession) {
    redirect("/admin/login")
  }

  const userId = params.id
  const supabase = createServerSupabaseClient()

  // Fetch user data
  const { data: user, error } = await supabase.from("users").select("*, plans(*)").eq("id", userId).single()

  if (error || !user) {
    notFound()
  }

  // Count user's plans
  const totalPlans = user.plans?.length || 0
  const activePlans = user.plans?.filter((plan) => !plan.canceled_at).length || 0

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/users" className="text-indigo-600 hover:text-indigo-900 flex items-center">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Users
        </Link>
      </div>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold">{user.name || "Unnamed User"}</h1>
          <p className="text-gray-500">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.is_admin && (
            <Badge className="bg-blue-100 text-blue-800 border-blue-200">
              <ShieldCheck className="h-3 w-3 mr-1" />
              Admin
            </Badge>
          )}
          {user.is_suspended && (
            <Badge className="bg-red-100 text-red-800 border-red-200">
              <Ban className="h-3 w-3 mr-1" />
              Suspended
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Account Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">Username</dt>
                <dd>{user.username || "N/A"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Joined</dt>
                <dd>{user.created_at ? format(new Date(user.created_at), "PPP") : "N/A"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Last Login</dt>
                <dd>{user.last_sign_in_at ? format(new Date(user.last_sign_in_at), "PPP") : "N/A"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">Total Plans</dt>
                <dd>{totalPlans}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Active Plans</dt>
                <dd>{activePlans}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Actions</CardTitle>
            <CardDescription>Manage this user account</CardDescription>
          </CardHeader>
          <CardContent>
            <UserDetailActions user={user} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User's Plans</CardTitle>
        </CardHeader>
        <CardContent>
          {user.plans && user.plans.length > 0 ? (
            <ul className="divide-y divide-gray-200">
              {user.plans.map((plan) => (
                <li key={plan.id} className="py-3">
                  <Link href={`/admin/plans/${plan.id}`} className="hover:text-indigo-600">
                    <div className="flex justify-between">
                      <span className="font-medium">{plan.title}</span>
                      <span className="text-sm text-gray-500">
                        {plan.time ? format(new Date(plan.time), "PPP") : "No date"}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 truncate">{plan.location}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500 text-center py-4">This user has not created any plans yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
