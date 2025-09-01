import { NextResponse } from "next/server"
import { manualTriggerHotnessCalculation } from "@/actions/analytics-actions"

export async function GET(request: Request) {
  try {
    // This is a simple admin endpoint to manually trigger hotness calculation
    // In a production environment, you would add authentication here
    const result = await manualTriggerHotnessCalculation()

    return NextResponse.json({
      success: true,
      message: "Hotness calculation triggered",
      result,
    })
  } catch (error) {
    console.error("Error triggering hotness calculation:", error)
    return NextResponse.json({ error: "Failed to trigger hotness calculation" }, { status: 500 })
  }
}
