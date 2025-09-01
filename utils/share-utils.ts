/**
 * Share a plan using the Web Share API or fallback to copying the link
 */
export const sharePlan = async (plan: { id: string; title: string }) => {
  const url = `${window.location.origin}/plan/${plan.id}`

  // Always try clipboard first as it's more reliable across browsers
  try {
    await navigator.clipboard.writeText(url)

    // After copying to clipboard, try Web Share API if available
    if (navigator.share) {
      try {
        await navigator.share({
          title: plan.title,
          text: `Check out this plan: ${plan.title}`,
          url: url,
        })
        return { success: true, shared: true, copied: true }
      } catch (error) {
        // If sharing fails, we already copied to clipboard, so return success
        console.log("Web Share API failed, but clipboard copy succeeded:", error)
        return { success: true, copied: true }
      }
    }

    // If Web Share API is not available, we still copied to clipboard
    return { success: true, copied: true }
  } catch (clipboardError) {
    console.error("Failed to copy to clipboard:", clipboardError)

    // If clipboard fails, try Web Share API as a last resort
    if (navigator.share) {
      try {
        await navigator.share({
          title: plan.title,
          text: `Check out this plan: ${plan.title}`,
          url: url,
        })
        return { success: true, shared: true }
      } catch (shareError) {
        console.error("Both clipboard and Web Share API failed:", shareError)
        return {
          success: false,
          error: "Unable to share or copy link. Please try again or copy the URL manually.",
        }
      }
    }

    return {
      success: false,
      error: "Failed to copy link. Your browser may not support this feature.",
    }
  }
}

/**
 * Generate a direct link to a plan
 */
export const getPlanLink = (planId: string) => {
  return `${window.location.origin}/plan/${planId}`
}
