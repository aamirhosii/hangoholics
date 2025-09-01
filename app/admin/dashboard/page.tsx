import { createServerSupabaseClient } from "@/lib/supabase-server"
import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import AdminPlanTable from "@/components/admin/admin-plan-table"
import AdminUserTable from "@/components/admin/admin-user-table"
import { PlanApprovalList } from "@/components/admin/plan-approval-list"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  // Check if admin is logged in
  const adminSession = cookies().get("admin_session")
  if (!adminSession) {
    redirect("/admin/login")
  }

  const supabase = createServerSupabaseClient()

  // Fetch users
  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false })

  // Fetch plans
  const { data: plans, error: plansError } = await supabase
    .from("plans")
    .select("*, users:user_id(name)")
    .order("created_at", { ascending: false })

  // Fetch pending plans - removed the non-existent "rejected" column filter
  const { data: pendingPlans, error: pendingError } = await supabase
    .from("plans")
    .select(`
      *,
      users:user_id (
        name,
        email
      )
    `)
    .eq("verify_status", false)
    .order("created_at", { ascending: false })

  if (usersError || plansError || pendingError) {
    console.error("Error fetching data:", { usersError, plansError, pendingError })
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <Link href="/admin/logout">
          <Button variant="outline">Logout</Button>
        </Link>
      </div>

      <Tabs defaultValue="pending">
        <TabsList className="mb-4">
          <TabsTrigger value="pending">Pending Plans ({pendingPlans?.length || 0})</TabsTrigger>
          <TabsTrigger value="plans">All Plans ({plans?.length || 0})</TabsTrigger>
          <TabsTrigger value="users">Users ({users?.length || 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <Card>
            <CardHeader>
              <CardTitle>Pending Plans</CardTitle>
            </CardHeader>
            <CardContent>
              <PlanApprovalList plans={pendingPlans || []} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plans">
          <Card>
            <CardHeader>
              <CardTitle>All Plans</CardTitle>
            </CardHeader>
            <CardContent>
              <AdminPlanTable plans={plans || []} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>Users</CardTitle>
            </CardHeader>
            <CardContent>
              <AdminUserTable initialUsers={users || []} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
