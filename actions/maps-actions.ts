"use server"

interface PlaceDetailsResult {
  success: boolean
  data?: {
    formattedAddress: string
    lat: number
    lng: number
  }
  error?: string
}

export async function getPlaceDetails(placeId: string): Promise<PlaceDetailsResult> {
  try {
    // Use OpenStreetMap's Nominatim service which doesn't require an API key
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(placeId)}&format=json&addressdetails=1&limit=1`,
      {
        headers: {
          "User-Agent": "Hangoholics/1.0",
          "Accept-Language": "en-US,en",
        },
        cache: "no-store",
      },
    )

    if (!response.ok) {
      throw new Error("Failed to fetch place details")
    }

    const data = await response.json()

    if (data && data.length > 0) {
      const result = data[0]

      // Format the address
      const formattedAddress = formatNominatimAddress(result)
      const lat = Number.parseFloat(result.lat)
      const lng = Number.parseFloat(result.lon)

      return {
        success: true,
        data: {
          formattedAddress,
          lat,
          lng,
        },
      }
    } else {
      return {
        success: false,
        error: "No results found",
      }
    }
  } catch (err) {
    console.error("Error in getPlaceDetails:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error occurred",
    }
  }
}

// Helper function to format address from Nominatim
function formatNominatimAddress(result: any): string {
  if (result.display_name) {
    return result.display_name
  }

  // Extract address components if available
  const address = result.address || {}
  const components = []

  if (address.house_number) components.push(address.house_number)
  if (address.road) components.push(address.road)
  if (address.suburb) components.push(address.suburb)
  if (address.city || address.town || address.village) {
    components.push(address.city || address.town || address.village)
  }
  if (address.county) components.push(address.county)
  if (address.state) components.push(address.state)
  if (address.postcode) components.push(address.postcode)
  if (address.country) components.push(address.country)

  return components.join(", ")
}
