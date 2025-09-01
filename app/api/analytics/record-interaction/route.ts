import { type NextRequest, NextResponse } from "next/server"
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { headers } from "next/headers"
import { v4 as uuidv4 } from "uuid"

export async function POST(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const planId = searchParams.get("planId")
  const interactionType = searchParams.get("type") || "view"
  const sessionId = searchParams.get("sessionId") || uuidv4()

  if (!planId) {
    return NextResponse.json({ error: "Missing planId" }, { status: 400 })
  }

  try {
    console.log(`Recording ${interactionType} for plan ${planId}`)

    const supabase = createRouteHandlerClient({ cookies })

    // Get user ID if authenticated
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user?.id || null

    // Get visitor IP address (for anonymous tracking)
    const headersList = headers()
    const ip = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "0.0.0.0"

    // Check if the viewer is the creator of the plan (only if logged in)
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

    // Insert interaction record
    const { error: insertError } = await supabase.from("plan_analytics").insert({
      plan_id: planId,
      user_id: userId,
      visitor_ip: ip,
      visit_type: isCreatorView ? `${interactionType}_creator` : interactionType,
      session_id: sessionId,
      is_creator_view: isCreatorView,
    })

    if (insertError) {
      console.error("Error inserting interaction:", insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    // Only update plan view count for non-creator views and view interactions
    if (!isCreatorView && interactionType === "view") {
      // First get the current view count
      const { data: planData, error: fetchError } = await supabase
        .from("plans")
        .select("view_count")
        .eq("id", planId)
        .single()

      if (fetchError) {
        console.error("Error fetching plan:", fetchError)
        return NextResponse.json({ error: fetchError.message }, { status: 500 })
      }

      // Calculate the new view count
      const currentViewCount = planData?.view_count || 0
      const newViewCount = currentViewCount + 1

      // Update the plan's view count directly
      const { error: updateError } = await supabase
        .from("plans")
        .update({
          view_count: newViewCount,
          last_viewed_at: new Date().toISOString(),
        })
        .eq("id", planId)

      if (updateError) {
        console.error("Error updating view count:", updateError)
        return NextResponse.json({ error: updateError.message }, { status: 500 })
      }
    }

    return NextResponse.json({
      success: true,
      sessionId,
      isCreatorView,
    })
  } catch (error) {
    console.error(`Error recording ${interactionType}:`, error)
    return NextResponse.json({ error: `Failed to record ${interactionType}` }, { status: 500 })
  }
}
