import { NextResponse } from "next/server"
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"

export async function GET() {
  try {
    const supabase = createRouteHandlerClient({ cookies })

    // Get current date/time
    const now = new Date()

    // Fetch plans that are:
    // 1. Verified
    // 2. Not canceled
    // 3. Have a future date
    // 4. Are public (visibility is null, undefined, or 'public')
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .eq("verify_status", true)
      .is("canceled_at", null)
      .gt("time", now.toISOString())
      .or("visibility.is.null,visibility.eq.public")
      .order("time", { ascending: true })

    if (error) {
      console.error("Error fetching plans:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in plans API route:", error)
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}
