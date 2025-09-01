import { NextResponse } from "next/server"

export async function GET() {
  // Use ONLY server-side environment variables
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.MAPS_API_KEY || ""

  if (!apiKey) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 })
  }

  // Return the script URL with the API key, specifically for Places API
  return NextResponse.json({
    url: `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&v=weekly`,
  })
}
