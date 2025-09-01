import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  // Hardcode the base URL instead of using environment variables
  const baseUrl = "https://plan-dropper.vercel.app"

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/api/", "/auth/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
