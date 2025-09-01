"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface ErrorBoundaryProps {
  children: React.ReactNode
}

export default function ErrorBoundary({ children }: ErrorBoundaryProps) {
  const [hasError, setHasError] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const handleError = (error: ErrorEvent) => {
      console.error("Caught client-side error:", error)
      setError(error.error || new Error("Unknown error occurred"))
      setHasError(true)
    }

    window.addEventListener("error", handleError)

    return () => {
      window.removeEventListener("error", handleError)
    }
  }, [])

  if (hasError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div className="flex items-center gap-3 text-red-500 mb-4">
            <AlertCircle className="h-6 w-6" />
            <h2 className="text-xl font-semibold">Something went wrong</h2>
          </div>

          <p className="text-gray-600 mb-4">
            We encountered an error while loading the application. Our team has been notified.
          </p>

          {error && (
            <div className="bg-gray-100 p-3 rounded-md mb-4 overflow-auto max-h-32">
              <code className="text-sm text-gray-800">{error.message}</code>
            </div>
          )}

          <div className="flex gap-3">
            <Button onClick={() => window.location.reload()} className="bg-hero-purple hover:bg-hero-purple/90">
              Reload Page
            </Button>
            <Button
              onClick={() => {
                setHasError(false)
                setError(null)
              }}
              variant="outline"
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
