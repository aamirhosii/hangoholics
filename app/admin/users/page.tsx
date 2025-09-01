import { createServerSupabaseClient } from "@/lib/supabase-server"
import { UsersGrid } from "@/components/admin/users-grid"

export const dynamic = "force-dynamic"

export default async function AdminUsersPage() {
  const supabase = createServerSupabaseClient()

  // Fetch users with pagination
  const { data: users, error } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) {
    console.error("Error fetching users:", error)
  }

  return (
    <div className="space-y-4">
      <div className="px-4 pt-4 md:pt-0 md:px-0">
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-gray-500 mt-1">Manage user accounts and permissions</p>
      </div>

      <div className="px-4 md:px-0">
        <UsersGrid users={users || []} />
      </div>
    </div>
  )
}
