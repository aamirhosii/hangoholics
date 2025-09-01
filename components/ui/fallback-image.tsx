"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { Skeleton } from "@/components/ui/skeleton"

interface FallbackImageProps {
  src: string | null | undefined
  alt: string
  width?: number
  height?: number
  className?: string
  fallbackSrc?: string
  priority?: boolean
  fill?: boolean
}

export function FallbackImage({
  src,
  alt,
  width = 100,
  height = 100,
  className = "",
  fallbackSrc = "/fallback-image.png",
  priority = false,
  fill = false,
}: FallbackImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(fallbackSrc)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!src) {
      setImgSrc(fallbackSrc)
      setLoading(false)
      return
    }

    // Clean up the URL
    let cleanSrc = src.trim()
    if (!cleanSrc.startsWith("/") && !cleanSrc.startsWith("http")) {
      cleanSrc = `/${cleanSrc}`
    }

    setImgSrc(cleanSrc)
    setLoading(true)
    setError(false)
  }, [src, fallbackSrc])

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: "#f3f4f6",
        minHeight: height ? `${height}px` : "auto",
        minWidth: width ? `${width}px` : "auto",
      }}
    >
      {loading && <Skeleton className="absolute inset-0" />}
      <Image
        src={imgSrc || "/placeholder.svg"}
        alt={alt}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        className={`${className} ${loading ? "opacity-0" : "opacity-100"} transition-opacity duration-300`}
        onLoad={() => setLoading(false)}
        onError={() => {
          console.warn(`Failed to load image: ${imgSrc}, using fallback`)
          setImgSrc(fallbackSrc)
          setError(true)
          setLoading(false)
        }}
        priority={priority}
        fill={fill}
        unoptimized={error || imgSrc === fallbackSrc}
      />
    </div>
  )
}
