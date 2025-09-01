import { type NextRequest, NextResponse } from "next/server"
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { v4 as uuidv4 } from "uuid"

export async function POST(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const planId = searchParams.get("planId")
  const sessionId = searchParams.get("sessionId") || uuidv4()

  if (!planId) {
    return NextResponse.json({ error: "Missing planId" }, { status: 400 })
  }

  try {
    console.log(`[ANALYTICS] Recording view for plan: ${planId}, session: ${sessionId}`)

    const supabase = createRouteHandlerClient({ cookies })

    // Get user ID if authenticated
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user?.id || null

    // Get visitor IP address (for anonymous tracking)
    const headersList = request.headers
    const ip = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "0.0.0.0"

    console.log(`[ANALYTICS] User ID: ${userId || "anonymous"}, IP: ${ip}`)

    // Check if the viewer is the creator of the plan (only if logged in)
    let isCreatorView = false
    if (userId) {
      const { data: planData, error: planError } = await supabase
        .from("plans")
        .select("user_id")
        .eq("id", planId)
        .single()

      if (planError) {
        console.error("[ANALYTICS] Error checking if user is creator:", planError)
      } else if (planData && planData.user_id === userId) {
        isCreatorView = true
        console.log("[ANALYTICS] This is a creator view")
      }
    }

    // Insert view record into analytics
    const { error: insertError } = await supabase.from("plan_analytics").insert({
      plan_id: planId,
      user_id: userId,
      visitor_ip: ip,
      visit_type: isCreatorView ? "view_creator" : "view",
      session_id: sessionId,
      is_creator_view: isCreatorView,
    })

    if (insertError) {
      console.error("[ANALYTICS] Error inserting view:", insertError)
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    console.log("[ANALYTICS] Successfully inserted view record")

    // Only update plan view count for non-creator views
    if (!isCreatorView) {
      // Use the RPC function to atomically increment the view count
      const { error: rpcError } = await supabase.rpc("increment_plan_view_count", { plan_id: planId })

      if (rpcError) {
        console.error("[ANALYTICS] Error incrementing view count via RPC:", rpcError)

        // Fallback: Update the plan's view count directly
        const { data: planData, error: fetchError } = await supabase
          .from("plans")
          .select("view_count")
          .eq("id", planId)
          .single()

        if (fetchError) {
          console.error("[ANALYTICS] Error fetching plan:", fetchError)
          return NextResponse.json({ error: fetchError.message }, { status: 500 })
        }

        // Calculate the new view count
        const currentViewCount = planData?.view_count || 0
        const newViewCount = currentViewCount + 1
        console.log(`[ANALYTICS] Updating view count from ${currentViewCount} to ${newViewCount}`)

        // Update the plan's view count directly
        const { error: updateError } = await supabase
          .from("plans")
          .update({
            view_count: newViewCount,
            last_viewed_at: new Date().toISOString(),
          })
          .eq("id", planId)

        if (updateError) {
          console.error("[ANALYTICS] Error updating view count:", updateError)
          return NextResponse.json({ error: updateError.message }, { status: 500 })
        }

        console.log("[ANALYTICS] Successfully updated view count via direct update")
      } else {
        console.log("[ANALYTICS] Successfully incremented view count via RPC")
      }
    }

    return NextResponse.json({
      success: true,
      sessionId,
      isCreatorView,
    })
  } catch (error) {
    console.error("[ANALYTICS] Unexpected error recording view:", error)
    return NextResponse.json({ error: "Failed to record view" }, { status: 500 })
  }
}
