import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const input = searchParams.get("input")
  const placeId = searchParams.get("placeId")

  // Get the API key from environment variables - ONLY use server-side variables
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.MAPS_API_KEY || ""

  if (!apiKey) {
    console.error("Google Maps API key is missing in environment variables")
    return NextResponse.json(
      {
        error: "Google Maps API key not configured. Please add GOOGLE_MAPS_API_KEY to your environment variables.",
      },
      { status: 500 },
    )
  }

  try {
    // Handle place autocomplete request
    if (input) {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}`,
      )

      const data = await response.json()

      if (data.status === "OK" || data.status === "ZERO_RESULTS") {
        return NextResponse.json({ predictions: data.predictions || [] })
      } else {
        console.error("Google Places API error:", data.status, data.error_message)

        let errorMessage = data.error_message || "Failed to fetch suggestions"
        let statusCode = 400

        // Provide more specific error messages for common issues
        if (data.status === "REQUEST_DENIED") {
          errorMessage =
            "Google Places API error: REQUEST_DENIED - This API project is not authorized to use this API. Please enable the Places API in your Google Cloud Console."
          statusCode = 403
        } else if (data.status === "INVALID_REQUEST") {
          errorMessage = "Invalid request to Google Places API. Please check your input parameters."
        } else if (data.status === "OVER_QUERY_LIMIT") {
          errorMessage = "Google Places API query limit exceeded. Please try again later."
          statusCode = 429
        }

        return NextResponse.json({ error: errorMessage }, { status: statusCode })
      }
    }

    // Handle place details request
    if (placeId) {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry,formatted_address&key=${apiKey}`,
      )

      const data = await response.json()

      if (data.status === "OK") {
        return NextResponse.json({ result: data.result })
      } else {
        console.error("Google Places API error:", data.status, data.error_message)
        return NextResponse.json({ error: data.error_message || "Failed to fetch place details" }, { status: 400 })
      }
    }

    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
  } catch (error) {
    console.error("Error proxying to Google Places API:", error)
    return NextResponse.json({ error: "Failed to connect to Google Places API" }, { status: 500 })
  }
}
