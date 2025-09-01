import { NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/supabase-server"

export async function POST() {
  try {
    const supabase = createServerSupabaseClient()

    // Reset all hotness scores to zero
    const { error } = await supabase.from("plan_analytics").update({
      hotness_score_daily: 0,
      hotness_score_weekly: 0,
      hotness_score_monthly: 0,
      last_score_calculation: new Date().toISOString(),
    })

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      message: "All hotness scores have been reset to zero",
    })
  } catch (error) {
    console.error("Error resetting hotness scores:", error)
    return NextResponse.json({ error: "Failed to reset hotness scores" }, { status: 500 })
  }
}
