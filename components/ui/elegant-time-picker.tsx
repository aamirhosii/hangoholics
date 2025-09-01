"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ClockIcon } from "lucide-react"

interface ElegantTimePickerProps {
  value: string
  onChange: (value: string) => void
  label?: React.ReactNode
  className?: string
}

export function ElegantTimePicker({ value, onChange, label, className }: ElegantTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [hours, minutes] = value.split(":").map(Number)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  // Generate time options
  const timeOptions = []
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const formattedHour = h.toString().padStart(2, "0")
      const formattedMinute = m.toString().padStart(2, "0")
      const time = `${formattedHour}:${formattedMinute}`
      const displayTime = `${h % 12 === 0 ? 12 : h % 12}:${formattedMinute} ${h < 12 ? "AM" : "PM"}`
      timeOptions.push({ value: time, display: displayTime })
    }
  }

  // Format the display time
  const displayTime = `${hours % 12 === 0 ? 12 : hours % 12}:${minutes.toString().padStart(2, "0")} ${
    hours < 12 ? "AM" : "PM"
  }`

  return (
    <div className="relative">
      {label && <Label className="text-gray-700 flex items-center gap-1.5 mb-1.5">{label}</Label>}
      <div className="relative" ref={dropdownRef}>
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "w-full justify-start text-left font-normal border-purple-200 hover:bg-purple-50 h-10",
            className,
          )}
        >
          <ClockIcon className="mr-2 h-4 w-4 text-purple-500" />
          {displayTime}
        </Button>

        {isOpen && (
          <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
            <div className="py-1">
              {timeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    "w-full text-left px-4 py-2 text-sm hover:bg-purple-50",
                    option.value === value ? "bg-purple-100 text-purple-700 font-medium" : "text-gray-700",
                  )}
                  onClick={() => {
                    onChange(option.value)
                    setIsOpen(false)
                  }}
                >
                  {option.display}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
