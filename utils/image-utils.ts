/**
 * Helper function to ensure image URLs are valid
 * @param url The image URL to check and fix
 * @param fallback The fallback image URL to use if the provided URL is invalid
 * @returns A valid image URL or fallback
 */
export function ensureValidImageUrl(url: string | null | undefined, fallback = "/fallback-image.png"): string {
  // If URL is null or undefined, return fallback
  if (!url) {
    return fallback
  }

  // Trim whitespace
  url = url.trim()

  // If it's a data URL, return it
  if (url.startsWith("data:")) {
    return url
  }

  // Check if URL is relative (doesn't start with http or https)
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    // Make sure it starts with a slash
    return url.startsWith("/") ? url : `/${url}`
  }

  // For external URLs, ensure they're properly formatted
  try {
    new URL(url)
    return url
  } catch (e) {
    console.error("Invalid URL:", url)
    return fallback
  }
}

/**
 * Check if an image exists at the given URL
 * @param url The image URL to check
 * @returns Promise that resolves to boolean indicating if image exists
 */
export async function checkImageExists(url: string): Promise<boolean> {
  // For client-side only
  if (typeof window === "undefined") return true

  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous" // Add CORS header
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = url
  })
}

/**
 * Preload an image to ensure it's in the browser cache
 * @param url The image URL to preload
 */
export function preloadImage(url: string | null | undefined): void {
  if (!url || typeof window === "undefined") return

  const img = new Image()
  img.crossOrigin = "anonymous" // Add CORS header
  img.src = ensureValidImageUrl(url)
}

/**
 * Get a fallback image URL based on the content type
 * @param type The type of content (user, plan, etc.)
 * @returns A fallback image URL
 */
export function getFallbackImage(type: "user" | "plan" | "event" | "generic" = "generic"): string {
  switch (type) {
    case "user":
      return "/images/default-profile.png"
    case "plan":
      return "/fallback-image.png"
    case "event":
      return "/social-gathering.png"
    default:
      return "/generic-user-silhouette.png"
  }
}
