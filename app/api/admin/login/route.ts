import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const returnTo = (formData.get("returnTo") as string) || "/admin"

    // For demo purposes, use hardcoded credentials
    if (email === "admin@example.com" && password === "admin123") {
      // Set admin session cookie
      cookies().set("admin_session", "true", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24, // 1 day
        path: "/",
      })

      // Redirect to admin dashboard or specified return URL
      return NextResponse.redirect(new URL(returnTo, request.url))
    } else {
      // Redirect back to login page with error
      return NextResponse.redirect(
        new URL(`/admin/login?error=credentials&returnTo=${encodeURIComponent(returnTo)}`, request.url),
      )
    }
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.redirect(new URL("/admin/login?error=unknown", request.url))
  }
}
