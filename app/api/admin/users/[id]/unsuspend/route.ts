import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const userId = params.id

  if (!userId) {
    return NextResponse.json({ error: "User ID is required" }, { status: 400 })
  }

  try {
    const supabase = createRouteHandlerClient({ cookies })

    // Check if the current user is an admin
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

    if (!currentUser?.is_admin) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 })
    }

    // Unsuspend the user
    const { error } = await supabase.from("users").update({ is_suspended: false }).eq("id", userId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error unsuspending user:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
