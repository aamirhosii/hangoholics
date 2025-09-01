import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET() {
  // Clear admin session cookie
  cookies().delete("admin_session")

  // Redirect to login page
  return NextResponse.redirect(new URL("/admin/login", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"))
}
