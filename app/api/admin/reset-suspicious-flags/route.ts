import { NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/supabase-server"

export async function GET() {
  try {
    const supabase = createServerSupabaseClient()

    // Reset all suspicious activity flags to false
    const { error } = await supabase
      .from("plans")
      .update({ suspicious_activity_detected: false })
      .eq("suspicious_activity_detected", true)

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      message: "All suspicious activity flags have been reset",
    })
  } catch (error) {
    console.error("Error resetting suspicious flags:", error)
    return NextResponse.json({ error: "Failed to reset suspicious flags" }, { status: 500 })
  }
}
