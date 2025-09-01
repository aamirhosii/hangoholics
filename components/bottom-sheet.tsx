"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  initialHeight?: "25%" | "50%" | "75%" | "full"
}

export function BottomSheet({ isOpen, onClose, title, children, initialHeight = "50%" }: BottomSheetProps) {
  const [startY, setStartY] = useState<number | null>(null)
  const [currentHeight, setCurrentHeight] = useState<string>(initialHeight)
  const [isDragging, setIsDragging] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)

  // Handle outside clicks
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sheetRef.current && !sheetRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen, onClose])

  // Handle touch start
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setStartY(e.touches[0].clientY)
      setIsDragging(true)
    }
  }

  // Handle touch move
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || startY === null) return

    const currentY = e.touches[0].clientY
    const deltaY = currentY - startY

    // If dragging down
    if (deltaY > 0) {
      const viewportHeight = window.innerHeight
      const newHeight = Math.max(0, viewportHeight - currentY)
      const percentage = Math.round((newHeight / viewportHeight) * 100)

      // Snap to predefined heights
      if (percentage < 15) {
        setCurrentHeight("0%")
      } else if (percentage < 35) {
        setCurrentHeight("25%")
      } else if (percentage < 65) {
        setCurrentHeight("50%")
      } else if (percentage < 85) {
        setCurrentHeight("75%")
      } else {
        setCurrentHeight("100%")
      }
    }
  }

  // Handle touch end
  const handleTouchEnd = () => {
    setIsDragging(false)
    setStartY(null)

    // If sheet is dragged to less than 15% height, close it
    if (currentHeight === "0%") {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-25 z-50 flex items-end justify-center">
      <div
        ref={sheetRef}
        className="bg-white rounded-t-xl w-full max-w-md transition-all duration-300 overflow-hidden"
        style={{ height: currentHeight }}
      >
        {/* Handle for dragging */}
        <div
          className="w-full h-6 flex items-center justify-center cursor-grab"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
        </div>

        {/* Header */}
        <div className="px-4 py-2 border-b border-gray-200 flex justify-between items-center">
          <h3 className="font-medium text-lg">{title || "Details"}</h3>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto" style={{ height: "calc(100% - 60px)" }}>
          {children}
        </div>
      </div>
    </div>
  )
}
