import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import type { Database } from "@/lib/database.types"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const error = requestUrl.searchParams.get("error")
  const errorDescription = requestUrl.searchParams.get("error_description")

  // Log the callback parameters for debugging
  console.log("Auth callback received:", {
    hasCode: !!code,
    error,
    errorDescription,
    url: request.url,
  })

  if (error) {
    console.error("OAuth error:", error, errorDescription)
    // Redirect to error page with the error description
    return NextResponse.redirect(
      new URL(
        `/auth/error?error=${encodeURIComponent(error)}&description=${encodeURIComponent(errorDescription || "")}`,
        requestUrl.origin,
      ),
    )
  }

  if (code) {
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient<Database>({ cookies: () => cookieStore })

    try {
      // Exchange the code for a session
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

      if (exchangeError) {
        console.error("Error exchanging code for session:", exchangeError)
        return NextResponse.redirect(
          new URL(
            `/auth/error?error=exchange_error&description=${encodeURIComponent(exchangeError.message)}`,
            requestUrl.origin,
          ),
        )
      }

      // Get the user after successful authentication
      const {
        data: { user },
        error: getUserError,
      } = await supabase.auth.getUser()

      if (getUserError) {
        console.error("Error getting user after authentication:", getUserError)
        return NextResponse.redirect(new URL("/auth/error", requestUrl.origin))
      }

      if (user) {
        console.log("User authenticated successfully:", user.id)

        // Check if user already exists in the users table
        const { data: existingUser, error: fetchError } = await supabase
          .from("users")
          .select("id")
          .eq("id", user.id)
          .maybeSingle()

        if (fetchError) {
          console.error("Error checking for existing user:", fetchError)
        }

        // If user doesn't exist in the users table, create a profile
        if (!existingUser && user.user_metadata) {
          console.log("Creating new user profile for:", user.id)

          // Generate a unique username if not provided
          let username =
            user.user_metadata.preferred_username ||
            user.user_metadata.username ||
            user.user_metadata.email?.split("@")[0] ||
            `user_${Math.floor(Math.random() * 10000)}`

          // Make sure username is lowercase
          username = username.toLowerCase()

          // Check if username already exists
          const { data: usernameCheck } = await supabase
            .from("users")
            .select("id")
            .eq("username", username)
            .maybeSingle()

          // If username exists, append a random number
          if (usernameCheck) {
            username = `${username}_${Math.floor(Math.random() * 10000)}`
          }

          const { error: insertError } = await supabase.from("users").insert([
            {
              id: user.id,
              name: user.user_metadata.full_name || user.user_metadata.name || "User",
              email: user.email,
              username,
              avatar_url: user.user_metadata.avatar_url || user.user_metadata.picture || null,
            },
          ])

          if (insertError) {
            console.error("Error creating user profile:", insertError)
          }
        }
      }
    } catch (error) {
      console.error("Error in auth callback:", error)
      // Redirect to error page if something goes wrong
      return NextResponse.redirect(new URL("/auth/error", requestUrl.origin))
    }
  } else {
    console.error("No code provided in auth callback")
    return NextResponse.redirect(new URL("/auth/error?error=no_code", requestUrl.origin))
  }

  // Redirect to the home page after successful authentication
  return NextResponse.redirect(requestUrl.origin)
}
