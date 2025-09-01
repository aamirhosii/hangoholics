import { createServerSupabaseClient } from "@/lib/supabase-server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { format } from "date-fns"

export async function AdminRecentUsers() {
  const supabase = createServerSupabaseClient()

  // Get recent users
  const { data: recentUsers } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Users</CardTitle>
      </CardHeader>
      <CardContent>
        {!recentUsers || recentUsers.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No users registered yet</p>
        ) : (
          <div className="space-y-4">
            {recentUsers.map((user) => (
              <div key={user.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <Link href={`/admin/users?search=${user.email}`} className="font-medium hover:underline">
                    {user.name || user.email}
                  </Link>
                  <p className="text-sm text-gray-500">{user.email}</p>
                </div>
                <div className="text-sm text-gray-500">
                  {user.created_at ? format(new Date(user.created_at), "MMM d, yyyy") : ""}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 text-center">
          <Link href="/admin/users" className="text-sm text-blue-600 hover:underline">
            View all users
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
