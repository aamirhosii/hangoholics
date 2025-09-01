/**
 * Default threshold for what's considered "nearby" (in kilometers)
 */
export const NEARBY_DISTANCE_THRESHOLD = 5 // 5 kilometers

/**
 * Calculate the distance between two points on Earth using the Haversine formula
 * @param lat1 Latitude of point 1 in decimal degrees
 * @param lon1 Longitude of point 1 in decimal degrees
 * @param lat2 Latitude of point 2 in decimal degrees
 * @param lon2 Longitude of point 2 in decimal degrees
 * @returns Distance in kilometers
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  // Convert latitude and longitude from degrees to radians
  const radLat1 = (Math.PI * lat1) / 180
  const radLon1 = (Math.PI * lon1) / 180
  const radLat2 = (Math.PI * lat2) / 180
  const radLon2 = (Math.PI * lon2) / 180

  // Haversine formula
  const dLat = radLat2 - radLat1
  const dLon = radLon2 - radLon1
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  // Earth's radius in kilometers
  const R = 6371

  // Calculate the distance
  return R * c
}

/**
 * Convert kilometers to miles
 * @param km Distance in kilometers
 * @returns Distance in miles
 */
export function kmToMiles(km: number): number {
  return km * 0.621371
}

/**
 * Convert miles to kilometers
 * @param miles Distance in miles
 * @returns Distance in kilometers
 */
export function milesToKm(miles: number): number {
  return miles / 0.621371
}

/**
 * Format distance for display
 * @param distance Distance in kilometers
 * @param useImperial Whether to use imperial units (miles)
 * @returns Formatted distance string
 */
export function formatDistance(distance: number, useImperial = false): string {
  if (useImperial) {
    const miles = kmToMiles(distance)
    if (miles < 0.1) {
      return "< 0.1 mi"
    } else if (miles < 10) {
      return `${miles.toFixed(1)} mi`
    } else {
      return `${Math.round(miles)} mi`
    }
  } else {
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`
    } else if (distance < 10) {
      return `${distance.toFixed(1)} km`
    } else {
      return `${Math.round(distance)} km`
    }
  }
}
