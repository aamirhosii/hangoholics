import { createServerSupabaseClient } from "@/lib/supabase-server"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function AdminSetupPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  // Check if user is authenticated and is admin
  const supabase = createServerSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    redirect("/admin/login")
  }

  const { data: user, error: userError } = await supabase
    .from("users")
    .select("is_admin")
    .eq("id", session.user.id)
    .single()

  if (userError || !user?.is_admin) {
    redirect("/admin/login")
  }

  // Get setup parameter
  const setup = searchParams.setup as string | undefined

  return (
    <div className="container mx-auto py-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-4">Admin Setup</h1>
        <p className="text-gray-600">This page allows you to run different setup tasks for the application.</p>
      </div>

      <div className="grid gap-6">
        {setup === "notifications" ? (
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Setup Notifications Table</h2>
            <p className="mb-4">
              This will create the notifications table in your database along with the necessary indexes and row-level
              security policies.
            </p>
            <form action="/api/admin/setup-notifications-table" method="POST">
              <Button type="submit" className="mr-2">
                Run Setup
              </Button>
              <Link href="/admin/dashboard">
                <Button variant="outline">Cancel</Button>
              </Link>
            </form>
          </div>
        ) : (
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Available Setup Tasks</h2>
            <ul className="space-y-2">
              <li>
                <Link href="/admin/setup?setup=notifications" className="text-blue-600 hover:underline">
                  Setup Notifications Table
                </Link>
              </li>
              {/* Add more setup tasks as needed */}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
