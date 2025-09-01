"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { Skeleton } from "@/components/ui/skeleton"
import { ensureValidImageUrl } from "@/utils/image-utils"

interface OptimizedImageProps {
  src: string | null | undefined
  alt: string
  width?: number
  height?: number
  className?: string
  fallbackSrc?: string
  priority?: boolean
  sizes?: string
  fill?: boolean
  quality?: number
  onLoad?: () => void
  onError?: () => void
}

export default function OptimizedImage({
  src,
  alt,
  width,
  height,
  className = "",
  fallbackSrc = "/fallback-image.png",
  priority = false,
  sizes,
  fill = false,
  quality = 80,
  onLoad,
  onError,
}: OptimizedImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(src || fallbackSrc)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    // Check if we're on mobile
    if (typeof window !== "undefined") {
      setIsMobile(window.innerWidth <= 768)

      const handleResize = () => {
        setIsMobile(window.innerWidth <= 768)
      }

      window.addEventListener("resize", handleResize)
      return () => window.removeEventListener("resize", handleResize)
    }
  }, [])

  useEffect(() => {
    if (!src) {
      setImgSrc(fallbackSrc)
      setIsLoading(false)
      return
    }

    // Clean up the URL
    const cleanSrc = ensureValidImageUrl(src, fallbackSrc)
    setImgSrc(cleanSrc)
    setIsLoading(true)
    setHasError(false)
  }, [src, fallbackSrc])

  const handleImageLoad = () => {
    setIsLoading(false)
    if (onLoad) onLoad()
  }

  const handleImageError = () => {
    console.warn(`Failed to load image: ${imgSrc}, using fallback`)
    setImgSrc(fallbackSrc)
    setHasError(true)
    setIsLoading(false)
    if (onError) onError()
  }

  // Use unoptimized for external URLs to avoid issues with Next.js Image optimization
  const isExternal = imgSrc && (imgSrc.startsWith("http://") || imgSrc.startsWith("https://"))

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        minHeight: height ? `${height}px` : "auto",
        minWidth: width ? `${width}px` : "auto",
        background: "#f3f4f6",
      }}
    >
      {isLoading && (
        <Skeleton
          className="absolute inset-0 rounded-md"
          style={{
            height: fill ? "100%" : height ? `${height}px` : "100%",
            width: fill ? "100%" : width ? `${width}px` : "100%",
          }}
        />
      )}

      <Image
        src={imgSrc || "/placeholder.svg"}
        alt={alt}
        width={fill ? undefined : width || 100}
        height={fill ? undefined : height || 100}
        className={`${className} ${isLoading ? "opacity-0" : "opacity-100"} transition-opacity duration-300 rounded-md responsive-image ${isMobile ? "mobile-no-radius" : ""}`}
        onLoad={handleImageLoad}
        onError={handleImageError}
        priority={priority}
        sizes={sizes || (isMobile ? "100vw" : "50vw")}
        fill={fill}
        quality={quality}
        unoptimized={hasError || isExternal || imgSrc === fallbackSrc}
      />
    </div>
  )
}
