import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    const planId = request.nextUrl.searchParams.get("planId")

    if (!planId) {
      return NextResponse.json({ error: "Plan ID is required" }, { status: 400 })
    }

    // Create a Supabase client
    const supabase = createRouteHandlerClient({ cookies })

    // Get the current user session
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user?.id

    // Check if the viewer is the creator of the plan
    let isCreatorView = false
    if (userId) {
      const { data: planData, error: planError } = await supabase
        .from("plans")
        .select("user_id")
        .eq("id", planId)
        .single()

      if (!planError && planData && planData.user_id === userId) {
        isCreatorView = true
      }
    }

    // Call the increment_plan_view_count function
    const { error } = await supabase.rpc("increment_plan_view_count", {
      plan_id: planId,
    })

    if (error) {
      console.error("Error incrementing view count:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      isCreatorView,
    })
  } catch (error) {
    console.error("Error in increment-view-count route:", error)
    return NextResponse.json({ error: "Failed to increment view count" }, { status: 500 })
  }
}
