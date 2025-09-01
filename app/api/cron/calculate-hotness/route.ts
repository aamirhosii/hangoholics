import { NextResponse } from "next/server"
import { calculateHotnessScores, applyDailyDecayToInactivePlans } from "@/actions/analytics-actions"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    // Verify the secret if provided
    const { searchParams } = new URL(request.url)
    const secret = searchParams.get("secret")

    // If a secret is set in the environment but doesn't match the request, reject
    if (process.env.CRON_SECRET && process.env.CRON_SECRET !== secret) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    }

    // Calculate hotness scores for all plans
    const { updatedPlans } = await calculateHotnessScores()

    // Apply decay to inactive plans
    const { decayedPlans } = await applyDailyDecayToInactivePlans()

    return NextResponse.json({
      success: true,
      message: `Hotness scores calculated for ${updatedPlans} plans and decay applied to ${decayedPlans} inactive plans`,
    })
  } catch (error) {
    console.error("Error calculating hotness scores:", error)
    return NextResponse.json({ error: "Failed to calculate hotness scores" }, { status: 500 })
  }
}
