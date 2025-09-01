"use server"

import { createServerSupabaseClient } from "@/lib/supabase-server"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createNotification } from "./notification-actions"

// Admin login action
export async function adminLogin(formData: FormData) {
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  if (!email || !password) {
    return { error: "Email and password are required" }
  }

  const supabase = createServerSupabaseClient()

  // Sign in with email and password
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (authError) {
    return { error: authError.message }
  }

  if (!authData.user) {
    return { error: "Authentication failed" }
  }

  // Check if the user is an admin
  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("is_admin")
    .eq("id", authData.user.id)
    .single()

  if (userError) {
    // Sign out if there was an error checking admin status
    await supabase.auth.signOut()
    return { error: "Failed to verify admin status" }
  }

  if (!userData?.is_admin) {
    // Sign out if the user is not an admin
    await supabase.auth.signOut()
    return { error: "You do not have admin privileges" }
  }

  // Set admin session cookie
  cookies().set("admin_session", "true", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24, // 1 day
    path: "/",
  })

  return { success: true }
}

// Admin logout action
export async function adminLogout() {
  const supabase = createServerSupabaseClient()
  await supabase.auth.signOut()

  // Clear admin session cookie
  cookies().delete("admin_session")

  redirect("/admin/login")
}

// Update user admin status
export async function updateUserAdminStatus(userId: string, isAdmin: boolean) {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to update user admin status")
  }

  // Update the user's admin status
  const { error } = await supabase.from("users").update({ is_admin: isAdmin }).eq("id", userId)

  if (error) {
    throw new Error(`Failed to update user admin status: ${error.message}`)
  }

  return { success: true }
}

// Delete user
export async function deleteUser(userId: string) {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to delete users")
  }

  // Delete the user
  const { error } = await supabase.from("users").delete().eq("id", userId)

  if (error) {
    throw new Error(`Failed to delete user: ${error.message}`)
  }

  return { success: true }
}

// Update plan verification status
export async function updatePlanVerificationStatus(planId: string, verifyStatus: boolean) {
  if (!planId) {
    throw new Error("Plan ID is required")
  }

  const supabase = createServerSupabaseClient()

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
  const { data, error } = await supabase
    .from("plans")
    .update({
      verify_status: verifyStatus,
    })
    .eq("id", planId)
    .select()

  if (error) {
    console.error("Error updating plan verification status:", error)
    throw new Error("Failed to update plan verification status")
  }

  // Send notification to the plan owner
  try {
    await createNotification({
      userId: plan.user_id,
      type: verifyStatus ? "plan_verified" : "plan_suspended",
      title: verifyStatus ? "Plan Verified" : "Plan Suspended",
      message: verifyStatus
        ? `Your plan "${plan.title}" has been verified by an admin.`
        : `Your plan "${plan.title}" has been suspended by an admin.`,
      planId: planId,
      data: {
        planId: planId,
        planTitle: plan.title,
        status: verifyStatus ? "verified" : "suspended",
      },
      link: `/my-plans`,
    })
  } catch (notificationError) {
    console.error("Error creating notification:", notificationError)
    // Continue anyway as the plan status was updated successfully
  }

  revalidatePath("/admin/approvals")
  revalidatePath("/admin/plans")
  revalidatePath("/admin/dashboard")

  return data[0]
}

// Delete plan
export async function deletePlan(planId: string) {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to delete plans")
  }

  // Delete the plan
  const { error } = await supabase.from("plans").delete().eq("id", planId)

  if (error) {
    throw new Error(`Failed to delete plan: ${error.message}`)
  }

  return { success: true }
}

// Suspend user
export async function suspendUser(userId: string, isSuspended: boolean) {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to suspend users")
  }

  // Get user details for notification
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("name, username")
    .eq("id", userId)
    .single()

  if (userError) {
    console.error("Error fetching user details:", userError)
    throw new Error("Failed to fetch user details")
  }

  // Update the user's suspended status
  const { error } = await supabase.from("users").update({ is_suspended: isSuspended }).eq("id", userId)

  if (error) {
    throw new Error(`Failed to update user suspension status: ${error.message}`)
  }

  // Send notification to the user
  if (isSuspended) {
    try {
      await createNotification({
        userId: userId,
        type: "user_suspended",
        title: "Account Suspended",
        message: "Your account has been suspended by an administrator. Please contact support for more information.",
        data: {
          userName: user.name || user.username,
          suspendedAt: new Date().toISOString(),
        },
      })
    } catch (notificationError) {
      console.error("Error creating suspension notification:", notificationError)
      // Continue anyway as the user was suspended successfully
    }
  }

  return { success: true }
}

// Get admin dashboard data
export async function getAdminDashboardData() {
  const supabase = createServerSupabaseClient()

  // Get counts
  const [{ count: totalUsers }, { count: totalPlans }, { count: totalParticipations }, { count: totalViews }] =
    await Promise.all([
      supabase.from("users").select("*", { count: "exact", head: true }),
      supabase.from("plans").select("*", { count: "exact", head: true }),
      supabase.from("event_participants").select("*", { count: "exact", head: true }),
      supabase.from("plan_analytics").select("*", { count: "exact", head: true }),
    ])

  // Get recent plans
  const { data: recentPlans } = await supabase
    .from("plans")
    .select("*, users(name)")
    .order("created_at", { ascending: false })
    .limit(5)

  // Get recent users
  const { data: recentUsers } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5)

  // Get suspicious plans
  const { data: suspiciousPlans } = await supabase
    .from("plans")
    .select("*")
    .eq("suspicious_activity_detected", true)
    .order("created_at", { ascending: false })
    .limit(5)

  return {
    metrics: {
      totalUsers: totalUsers || 0,
      totalPlans: totalPlans || 0,
      totalParticipations: totalParticipations || 0,
      totalViews: totalViews || 0,
    },
    recentPlans: recentPlans || [],
    recentUsers: recentUsers || [],
    suspiciousPlans: suspiciousPlans || [],
  }
}

// Reset suspicious flag for a plan
export async function resetSuspiciousFlag(planId: string) {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to reset suspicious flags")
  }

  // Reset the suspicious flag
  const { error } = await supabase.from("plans").update({ suspicious_activity_detected: false }).eq("id", planId)

  if (error) {
    throw new Error(`Failed to reset suspicious flag: ${error.message}`)
  }

  return { success: true }
}

// Recalculate hotness score for a plan
export async function recalculateHotness(planId: string) {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to recalculate hotness scores")
  }

  // Get plan analytics
  const { data: analytics, error: analyticsError } = await supabase
    .from("plan_analytics")
    .select("views, joins, shares")
    .eq("plan_id", planId)
    .single()

  if (analyticsError) {
    throw new Error(`Failed to get plan analytics: ${analyticsError.message}`)
  }

  if (!analytics) {
    throw new Error("No analytics found for this plan")
  }

  // Calculate hotness score
  const views = analytics.views || 0
  const joins = analytics.joins || 0
  const shares = analytics.shares || 0

  const hotnessScore = views * 1 + joins * 5 + shares * 3

  // Update the plan's hotness score
  const { error } = await supabase.from("plans").update({ hotness_score: hotnessScore }).eq("id", planId)

  if (error) {
    throw new Error(`Failed to update hotness score: ${error.message}`)
  }

  return { success: true, score: hotnessScore }
}

// Recalculate all hotness scores
export async function recalculateAllHotnessScores() {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to recalculate all hotness scores")
  }

  // Get all plans with analytics
  const { data: plans, error: plansError } = await supabase
    .from("plans")
    .select("id, plan_analytics(views, joins, shares)")

  if (plansError) {
    throw new Error(`Failed to get plans: ${plansError.message}`)
  }

  if (!plans || plans.length === 0) {
    return { success: true, message: "No plans found to update" }
  }

  // Update each plan's hotness score
  const updates = plans.map(async (plan) => {
    const analytics = plan.plan_analytics?.[0]
    if (!analytics) return null

    const views = analytics.views || 0
    const joins = analytics.joins || 0
    const shares = analytics.shares || 0

    const hotnessScore = views * 1 + joins * 5 + shares * 3

    return supabase.from("plans").update({ hotness_score: hotnessScore }).eq("id", plan.id)
  })

  await Promise.all(updates.filter(Boolean))

  return { success: true, message: `Updated ${plans.length} plans` }
}

// Reset all suspicious flags
export async function resetAllSuspiciousFlags() {
  const supabase = createServerSupabaseClient()

  // Check if current user is admin
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error("Not authenticated")
  }

  const { data: currentUser } = await supabase.from("users").select("is_admin").eq("id", session.user.id).single()

  if (!currentUser?.is_admin) {
    throw new Error("You do not have permission to reset all suspicious flags")
  }

  // Reset all suspicious flags
  const { error, count } = await supabase
    .from("plans")
    .update({ suspicious_activity_detected: false })
    .eq("suspicious_activity_detected", true)

  if (error) {
    throw new Error(`Failed to reset suspicious flags: ${error.message}`)
  }

  return { success: true, count }
}

// Create admin user
export async function createAdminUser(formData: FormData) {
  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required" }
  }

  const supabase = createServerSupabaseClient()

  // Create user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  })

  if (authError) {
    return { error: authError.message }
  }

  if (!authData.user) {
    return { error: "Failed to create user" }
  }

  // Set user as admin
  const { error: userError } = await supabase.from("users").insert({
    id: authData.user.id,
    name,
    email,
    is_admin: true,
  })

  if (userError) {
    return { error: `Failed to set user as admin: ${userError.message}` }
  }

  return { success: true }
}

// Add more admin actions as needed
