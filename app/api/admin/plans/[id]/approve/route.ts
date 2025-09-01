import { NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import { cookies } from "next/headers"
import { createNotification } from "@/actions/notification-actions"

export async function POST(request: Request, { params }: { params: { id: string } }) {
  // Check if admin is logged in
  const adminSession = cookies().get("admin_session")
  if (!adminSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const planId = params.id
  if (!planId) {
    return NextResponse.json({ error: "Plan ID is required" }, { status: 400 })
  }

  try {
    const supabase = createServerSupabaseClient()

    // Get the plan details first to get the user_id
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("user_id, title")
      .eq("id", planId)
      .single()

    if (planError) {
      console.error("Error fetching plan:", planError)
      return NextResponse.json({ error: "Failed to fetch plan details" }, { status: 500 })
    }

    // Update the plan's verification status
    const { error } = await supabase
      .from("plans")
      .update({
        verify_status: true,
      })
      .eq("id", planId)

    if (error) {
      console.error("Error updating plan verification status:", error)
      return NextResponse.json({ error: "Failed to update plan verification status" }, { status: 500 })
    }

    // Send notification to the plan owner
    try {
      await createNotification({
        userId: plan.user_id,
        type: "plan_verified",
        title: "Plan Verified",
        message: `Your plan "${plan.title}" has been verified by an admin.`,
        planId: planId,
        data: {
          planId: planId,
          planTitle: plan.title,
          status: "verified",
        },
        link: `/my-plans`,
      })
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue anyway as the plan status was updated successfully
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error approving plan:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
