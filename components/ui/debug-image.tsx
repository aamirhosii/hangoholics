"use client"

import type React from "react"

import { useState } from "react"

interface DebugImageProps {
  src: string | null | undefined
  alt: string
  width?: number | string
  height?: number | string
  className?: string
}

export function DebugImage({ src, alt, width = 300, height = 200, className = "" }: DebugImageProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const handleLoad = () => {
    setIsLoading(false)
    setHasError(false)
  }

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoading(false)
    setHasError(true)
    setErrorMessage(`Failed to load image: ${src || "undefined source"}`)
    console.error("Image failed to load:", src)
  }

  // Convert width and height to string with px if they're numbers
  const widthStyle = typeof width === "number" ? `${width}px` : width
  const heightStyle = typeof height === "number" ? `${height}px` : height

  return (
    <div
      className={`relative overflow-hidden border border-dashed border-gray-300 ${className}`}
      style={{ width: widthStyle, height: heightStyle }}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <div className="text-xs text-gray-500">Loading...</div>
        </div>
      )}

      {hasError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 p-2">
          <div className="text-xs text-red-500 text-center">{errorMessage}</div>
          <div className="mt-2 text-xs text-gray-500">Source: {src || "undefined"}</div>
        </div>
      ) : (
        <img
          src={src || "/placeholder.svg"}
          alt={alt}
          className={`w-full h-full object-cover ${isLoading ? "opacity-50" : "opacity-100"} transition-opacity duration-300`}
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
        />
      )}
    </div>
  )
}
