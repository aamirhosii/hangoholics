"use server"

import { createClient } from "@/lib/supabase-server"
import { revalidatePath } from "next/cache"
import { createNotification } from "@/actions/notification-actions"
import { recalculateAllHotnessScores } from "@/actions/analytics-actions"

export async function recalculateAllHotnessScoresAction() {
  await recalculateAllHotnessScores()
  revalidatePath("/admin/plans")
}

export async function approvePlan(planId: string) {
  const supabase = createClient()

  // Get the plan details first to get the user_id
  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("user_id, title")
    .eq("id", planId)
    .single()

  if (planError) {
    console.error("Error fetching plan:", planError)
    throw new Error("Failed to fetch plan details")
  }

  // Update the plan's verification status
  const { error } = await supabase.from("plans").update({ verified: true, rejected: false }).eq("id", planId)

  if (error) {
    console.error("Error approving plan:", error)
    throw new Error("Failed to approve plan")
  }

  // Send notification to the plan creator
  if (plan.user_id) {
    try {
      await createNotification({
        userId: plan.user_id,
        type: "plan_update",
        title: "Plan Approved",
        message: `Your plan "${plan.title}" has been approved by an admin.`,
        data: { planId },
        link: `/plan/${planId}`,
      })
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue even if notification fails
    }
  }

  // Revalidate relevant paths
  revalidatePath("/admin/approvals")
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/plans")

  return { success: true }
}

export async function rejectPlan(planId: string) {
  const supabase = createClient()

  // Get the plan details first to get the user_id
  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("user_id, title")
    .eq("id", planId)
    .single()

  if (planError) {
    console.error("Error fetching plan:", planError)
    throw new Error("Failed to fetch plan details")
  }

  // Update the plan's verification status
  const { error } = await supabase.from("plans").update({ verified: false, rejected: true }).eq("id", planId)

  if (error) {
    console.error("Error rejecting plan:", error)
    throw new Error("Failed to reject plan")
  }

  // Send notification to the plan creator
  if (plan.user_id) {
    try {
      await createNotification({
        userId: plan.user_id,
        type: "plan_update",
        title: "Plan Rejected",
        message: `Your plan "${plan.title}" has been rejected by an admin.`,
        data: { planId },
        link: `/plan/${planId}`,
      })
    } catch (notificationError) {
      console.error("Error creating notification:", notificationError)
      // Continue even if notification fails
    }
  }

  // Revalidate relevant paths
  revalidatePath("/admin/approvals")
  revalidatePath("/admin/dashboard")
  revalidatePath("/admin/plans")

  return { success: true }
}
