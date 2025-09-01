import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  // Get the pathname of the request
  const path = request.nextUrl.pathname

  // Check if the path starts with /admin but is not /admin/login
  if (
    path.startsWith("/admin") &&
    path !== "/admin/login" &&
    !path.startsWith("/admin/api/") &&
    path !== "/admin/logout"
  ) {
    // Check if the user is authenticated by looking for a session cookie
    const isAuthenticated = request.cookies.has("admin_session")

    // If not authenticated, redirect to the login page
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/admin/login", request.url))
    }
  }

  return NextResponse.next()
}

// Configure the middleware to run only on admin routes
export const config = {
  matcher: "/admin/:path*",
}
