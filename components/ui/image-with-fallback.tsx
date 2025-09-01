"use client"

import { useState, useEffect } from "react"
import Image, { type ImageProps } from "next/image"

interface ImageWithFallbackProps extends Omit<ImageProps, "src" | "onError"> {
  src: string | null | undefined
  fallbackSrc?: string
  alt: string
}

export function ImageWithFallback({ src, fallbackSrc = "/fallback-image.png", alt, ...rest }: ImageWithFallbackProps) {
  const [imgSrc, setImgSrc] = useState<string>(fallbackSrc)
  const [error, setError] = useState<boolean>(false)

  useEffect(() => {
    if (!src) {
      setImgSrc(fallbackSrc)
      return
    }

    // Clean up the URL
    let cleanSrc = src.trim()
    if (!cleanSrc.startsWith("/") && !cleanSrc.startsWith("http")) {
      cleanSrc = `/${cleanSrc}`
    }

    setImgSrc(cleanSrc)
    setError(false)
  }, [src, fallbackSrc])

  const handleError = () => {
    if (imgSrc !== fallbackSrc) {
      console.warn(`Failed to load image: ${imgSrc}, using fallback`)
      setImgSrc(fallbackSrc)
      setError(true)
    }
  }

  return (
    <div className="relative overflow-hidden" style={{ background: "#f3f4f6" }}>
      <Image
        {...rest}
        src={imgSrc || "/placeholder.svg"}
        alt={alt}
        onError={handleError}
        unoptimized={true} // Set to true to bypass Next.js image optimization
        loading="eager" // Load images eagerly
        style={{
          ...rest.style,
          objectFit: "cover",
        }}
      />
    </div>
  )
}
