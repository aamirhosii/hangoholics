"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClientSupabaseClient } from "@/lib/supabase"
import { Loader2, Lock, Mail, AlertCircle, CheckCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface AdminLoginFormProps {
  returnTo?: string
}

export default function AdminLoginForm({ returnTo = "/admin" }: AdminLoginFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClientSupabaseClient()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      // First, sign in the user
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        setError("Invalid credentials. Please check your email and password.")
        return
      }

      if (!authData.session) {
        setError("No session was created. Please try again.")
        return
      }

      // Then check if the user is an admin
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("is_admin")
        .eq("id", authData.session.user.id)
        .single()

      if (userError || !userData) {
        // Sign out the user if there was an error or user not found
        await supabase.auth.signOut()
        setError("User not found or database error. Please contact support.")
        return
      }

      if (!userData.is_admin) {
        // Sign out the user if they're not an admin
        await supabase.auth.signOut()
        setError("You do not have admin privileges. Access denied.")
        return
      }

      // If all checks pass, show success message and redirect
      setSuccess("Login successful! Redirecting to admin dashboard...")

      // Short delay to show the success message
      setTimeout(() => {
        router.push(returnTo)
      }, 1000)
    } catch (error) {
      console.error("Login error:", error)
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert variant="default" className="bg-green-50 text-green-800 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="email" className="text-gray-700 flex items-center gap-1">
          <Mail className="h-4 w-4 text-blue-800" />
          <span>Email</span>
        </Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="border-gray-200 focus:border-blue-700 focus:ring-blue-700"
          placeholder="admin@example.com"
          disabled={isLoading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-gray-700 flex items-center gap-1">
          <Lock className="h-4 w-4 text-blue-800" />
          <span>Password</span>
        </Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="border-gray-200 focus:border-blue-700 focus:ring-blue-700"
          disabled={isLoading}
        />
      </div>

      <Button
        type="submit"
        className="w-full bg-[#cdb4e0] hover:bg-[#c0a6d3] text-black font-medium"
        disabled={isLoading}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Authenticating...
          </span>
        ) : (
          "Login to Admin Panel"
        )}
      </Button>
    </form>
  )
}
