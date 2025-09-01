"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRouter } from "next/navigation"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import { MailIcon, LockIcon, UserIcon, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import Link from "next/link"

interface SignInFormProps {
  defaultTab?: "signin" | "signup"
}

export default function SignInForm({ defaultTab = "signin" }: SignInFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [isCheckingUsername, setIsCheckingUsername] = useState(false)
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null)
  const router = useRouter()
  const supabase = createClientSupabaseClient()
  const [agreedToTerms, setAgreedToTerms] = useState(false)

  // Form fields
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [emailOrUsername, setEmailOrUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  // Check for existing session on component mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (error) {
          console.error("Error checking session:", error)
          return
        }

        // Check for URL parameters that might indicate an auth callback
        const params = new URLSearchParams(window.location.search)
        const hasAuthParams = params.has("code") || params.has("error") || params.has("provider")

        if (data.session) {
          // If we have a session and we're on the sign-in page, redirect to home
          if (window.location.pathname.includes("/auth") || hasAuthParams) {
            // Use router instead of direct window location
            router.push("/")
          }
        }
      } catch (error) {
        console.error("Error in checkSession:", error)
      }
    }

    checkSession()
  }, [supabase.auth, router])

  // Check username availability with debounce
  useEffect(() => {
    if (!username || username.length < 3) {
      setUsernameAvailable(null)
      return
    }

    const checkUsername = async () => {
      setIsCheckingUsername(true)
      try {
        // Check if username exists in the users table
        const { data, error } = await supabase
          .from("users")
          .select("id")
          .eq("username", username.toLowerCase())
          .maybeSingle()

        if (error) {
          console.error("Error checking username:", error)
          setUsernameAvailable(null)
        } else {
          setUsernameAvailable(!data)
        }
      } catch (error) {
        console.error("Error in checkUsername:", error)
        setUsernameAvailable(null)
      } finally {
        setIsCheckingUsername(false)
      }
    }

    const timeoutId = setTimeout(checkUsername, 500)
    return () => clearTimeout(timeoutId)
  }, [username, supabase])

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    setSuccess("")

    try {
      // Check if input is an email
      const isEmail = emailOrUsername.includes("@")

      if (isEmail) {
        // Sign in with email
        const { error } = await supabase.auth.signInWithPassword({
          email: emailOrUsername,
          password,
        })

        if (error) {
          setError(error.message)
          setIsLoading(false)
        } else {
          setSuccess("Signed in successfully!")

          // Force a hard refresh after successful sign-in
          setTimeout(() => {
            window.location.href = "/"
          }, 1000)
        }
      } else {
        // Sign in with username
        // First, get the user's email by username
        const { data, error: userError } = await supabase
          .from("users")
          .select("email")
          .eq("username", emailOrUsername.toLowerCase())
          .single()

        if (userError || !data) {
          setError("User not found. Please check your username.")
          setIsLoading(false)
          return
        }

        // Then sign in with the email
        const { error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password,
        })

        if (error) {
          setError(error.message)
          setIsLoading(false)
        } else {
          setSuccess("Signed in successfully!")

          // Force a hard refresh after successful sign-in
          setTimeout(() => {
            window.location.href = "/"
          }, 1000)
        }
      }
    } catch (error) {
      console.error("Sign in error:", error)
      setError("Something went wrong. Please try again.")
      setIsLoading(false)
    }
  }

  async function handleGoogleSignIn() {
    setIsGoogleLoading(true)
    setError("")

    try {
      // Use the production domain for redirect
      const redirectUrl = "https://www.hangoholics.com"
      console.log("Google sign-in redirect URL:", redirectUrl)

      // Call the Supabase OAuth sign-in method with proper configuration
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl, // Use the production domain
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      })

      if (error) {
        console.error("Google sign-in error:", error)
        setError(`Failed to sign in with Google: ${error.message}`)
        setIsGoogleLoading(false)
        return
      }

      // Log success but don't set isGoogleLoading to false since we're redirecting
      console.log("Google sign-in initiated successfully, redirecting...", data)
    } catch (error) {
      console.error("Google sign-in error:", error)
      setError(`Failed to sign in with Google: ${error instanceof Error ? error.message : String(error)}`)
      setIsGoogleLoading(false)
    }
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    setSuccess("")

    if (!agreedToTerms) {
      setError("You must agree to the Terms of Use and Privacy Policy to create an account")
      setIsLoading(false)
      return
    }

    if (username.length < 3) {
      setError("Username must be at least 3 characters")
      setIsLoading(false)
      return
    }

    try {
      // Check username availability one more time before signup
      const { data: usernameData, error: usernameError } = await supabase
        .from("users")
        .select("id")
        .eq("username", username.toLowerCase())
        .maybeSingle()

      if (usernameError) {
        console.error("Error checking username:", usernameError)
        setError("Error checking username availability. Please try again.")
        setIsLoading(false)
        return
      }

      if (usernameData) {
        setError("Username is already taken. Please choose another one.")
        setIsLoading(false)
        return
      }

      // Sign up with Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            username: username.toLowerCase(),
          },
          emailRedirectTo: `https://www.hangoholics.com`,
        },
      })

      if (error) {
        setError(error.message)
        setIsLoading(false)
      } else if (data.user) {
        try {
          // Create a profile in the public users table
          const { error: profileError } = await supabase.from("users").insert([
            {
              id: data.user.id,
              name,
              email,
              username: username.toLowerCase(),
            },
          ])

          if (profileError) {
            console.error("Error creating user profile:", profileError)
            setError(`Error creating user profile: ${profileError.message}`)
            setIsLoading(false)
          } else {
            // Check if email confirmation is required
            if (data.session) {
              // Email confirmation is not required, user is signed in
              setSuccess("Account created successfully! Signing you in...")

              // Force a hard refresh after successful sign-up
              setTimeout(() => {
                window.location.href = "/"
              }, 1000)
            } else {
              // Email confirmation is required
              setSuccess(
                "Account created successfully! Please check your email to confirm your account before signing in.",
              )
              setIsLoading(false)

              // Clear form fields
              setName("")
              setUsername("")
              setEmail("")
              setPassword("")
            }
          }
        } catch (insertError) {
          console.error("Error inserting user profile:", insertError)
          setError("Error creating user profile. Please try again.")
          setIsLoading(false)
        }
      }
    } catch (error) {
      console.error("Sign up error:", error)
      setError(`Something went wrong: ${error instanceof Error ? error.message : String(error)}`)
      setIsLoading(false)
    }
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg max-w-md w-full mx-auto">
      <Tabs defaultValue={defaultTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-5 bg-gray-50 rounded-lg p-1">
          <TabsTrigger
            value="signin"
            className="rounded-md data-[state=active]:bg-white data-[state=active]:text-[#3d3641] data-[state=active]:shadow-sm"
          >
            Sign In
          </TabsTrigger>
          <TabsTrigger
            value="signup"
            className="rounded-md data-[state=active]:bg-white data-[state=active]:text-[#3d3641] data-[state=active]:shadow-sm"
          >
            Sign Up
          </TabsTrigger>
        </TabsList>

        <TabsContent value="signin">
          <form onSubmit={handleSignIn} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="signin-email-username" className="text-gray-700 flex items-center gap-1 font-medium">
                <UserIcon className="h-4 w-4 text-[#CDB4DB]" />
                <span>Email or Username</span>
              </Label>
              <Input
                id="signin-email-username"
                name="emailOrUsername"
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                required
                className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                placeholder="Enter your email or username"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="signin-password" className="text-gray-700 flex items-center gap-1 font-medium">
                <LockIcon className="h-4 w-4 text-[#CDB4DB]" />
                <span>Password</span>
              </Label>
              <Input
                id="signin-password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
              />
            </div>

            {error && (
              <Alert variant="destructive" className="bg-red-50 text-red-600 border-red-200 rounded-lg py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="bg-green-50 text-green-600 border-green-200 rounded-lg py-2">
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium rounded-lg py-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </span>
              ) : (
                "Sign In"
              )}
            </Button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading}
              className="w-full border-gray-200 hover:bg-gray-50 rounded-lg text-gray-700"
            >
              {isGoogleLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connecting...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                    <path d="M1 1h22v22H1z" fill="none" />
                  </svg>
                  Sign in with Google
                </span>
              )}
            </Button>
          </form>
        </TabsContent>

        <TabsContent value="signup">
          <form onSubmit={handleSignUp} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="signup-name" className="text-gray-700 flex items-center gap-1 font-medium">
                <UserIcon className="h-4 w-4 text-[#CDB4DB]" />
                <span>Full Name</span>
              </Label>
              <Input
                id="signup-name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                placeholder="Enter your full name"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="signup-username" className="text-gray-700 flex items-center gap-1 font-medium">
                <UserIcon className="h-4 w-4 text-[#CDB4DB]" />
                <span>Username</span>
              </Label>
              <div className="relative">
                <Input
                  id="signup-username"
                  name="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength={3}
                  className={`border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg ${
                    usernameAvailable === true
                      ? "border-green-300 pr-10"
                      : usernameAvailable === false
                        ? "border-red-300 pr-10"
                        : ""
                  }`}
                  placeholder="Choose a username"
                />
                {isCheckingUsername && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                  </div>
                )}
                {!isCheckingUsername && usernameAvailable === true && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  </div>
                )}
                {!isCheckingUsername && usernameAvailable === false && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  </div>
                )}
              </div>
              {username.length > 0 && username.length < 3 && (
                <p className="text-xs text-amber-600">Username must be at least 3 characters</p>
              )}
              {!isCheckingUsername && usernameAvailable === false && (
                <p className="text-xs text-red-500">Username is already taken</p>
              )}
              {!isCheckingUsername && usernameAvailable === true && (
                <p className="text-xs text-green-500">Username is available</p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="signup-email" className="text-gray-700 flex items-center gap-1 font-medium">
                <MailIcon className="h-4 w-4 text-[#CDB4DB]" />
                <span>Email</span>
              </Label>
              <Input
                id="signup-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                placeholder="Enter your email address"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="signup-password" className="text-gray-700 flex items-center gap-1 font-medium">
                <LockIcon className="h-4 w-4 text-[#CDB4DB]" />
                <span>Password</span>
              </Label>
              <Input
                id="signup-password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="border-gray-200 focus:border-[#CDB4DB] focus:ring-[#CDB4DB] rounded-lg"
                placeholder="Create a password"
              />
              {password && password.length < 6 && (
                <p className="text-xs text-amber-600">Password must be at least 6 characters</p>
              )}
            </div>

            <div className="flex items-start mt-3">
              <div className="flex items-center h-5">
                <input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="w-4 h-4 border border-gray-300 rounded bg-gray-50 focus:ring-2 focus:ring-[#CDB4DB]"
                  required
                />
              </div>
              <div className="ml-3 text-sm">
                <label htmlFor="terms" className="font-light text-gray-600">
                  I agree to the{" "}
                  <Link href="/terms-of-use" className="font-medium text-[#3d3641] hover:underline">
                    Terms of Use
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy-policy" className="font-medium text-[#3d3641] hover:underline">
                    Privacy Policy
                  </Link>
                </label>
              </div>
            </div>

            {error && (
              <Alert variant="destructive" className="bg-red-50 text-red-600 border-red-200 rounded-lg py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="bg-green-50 text-green-600 border-green-200 rounded-lg py-2">
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium rounded-lg py-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </span>
              ) : (
                "Sign Up"
              )}
            </Button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or continue with</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading}
              className="w-full border-gray-200 hover:bg-gray-50 rounded-lg text-gray-700"
            >
              {isGoogleLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Connecting...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                    <path d="M1 1h22v22H1z" fill="none" />
                  </svg>
                  Sign up with Google
                </span>
              )}
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  )
}
