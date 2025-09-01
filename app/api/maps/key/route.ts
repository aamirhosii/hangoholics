import { NextResponse } from "next/server"

export async function GET() {
  // Get the API key from environment variables - ONLY use server-side variables
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.MAPS_API_KEY || ""

  if (!apiKey) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 })
  }

  // Return the API key
  return NextResponse.json({ key: apiKey })
}
