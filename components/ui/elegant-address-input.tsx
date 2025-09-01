"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Search, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useDebounce } from "@/hooks/use-debounce"

interface AddressInputProps {
  value: string
  onChange: (value: string, lat?: number, lng?: number) => void
  placeholder?: string
  className?: string
}

interface PlacePrediction {
  description: string
  place_id: string
}

export function ElegantAddressInput({
  value,
  onChange,
  placeholder = "Enter an address...",
  className = "",
}: AddressInputProps) {
  // State
  const [inputValue, setInputValue] = useState(value || "")
  const [predictions, setPredictions] = useState<PlacePrediction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPredictions, setShowPredictions] = useState(false)

  // Refs
  const inputRef = useRef<HTMLInputElement>(null)
  const predictionsRef = useRef<HTMLDivElement>(null)

  // Debounced value for API calls
  const debouncedValue = useDebounce(inputValue, 300)

  // Sync with parent component value
  useEffect(() => {
    if (value !== inputValue) {
      setInputValue(value || "")
    }
  }, [value])

  // Fetch predictions when input changes
  useEffect(() => {
    const fetchPredictions = async () => {
      if (!debouncedValue || debouncedValue.length < 3) {
        setPredictions([])
        return
      }

      setIsLoading(true)
      setError("")

      try {
        const response = await fetch(`/api/maps/proxy?input=${encodeURIComponent(debouncedValue)}`)

        if (!response.ok) {
          throw new Error("Failed to fetch address suggestions")
        }

        const data = await response.json()

        if (data.error) {
          throw new Error(data.error)
        }

        setPredictions(data.predictions || [])
        if (data.predictions?.length > 0) {
          setShowPredictions(true)
        }
      } catch (err) {
        console.error("Error fetching predictions:", err)
        setError("Failed to fetch address suggestions")
        setPredictions([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchPredictions()
  }, [debouncedValue])

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setInputValue(newValue)

    // Always update parent with current text value
    onChange(newValue, undefined, undefined)

    if (!newValue) {
      setPredictions([])
      setShowPredictions(false)
    }
  }

  // Handle prediction selection
  const selectPrediction = async (prediction: PlacePrediction) => {
    // First update the UI immediately
    setInputValue(prediction.description)
    onChange(prediction.description, undefined, undefined)
    setShowPredictions(false)

    // Then fetch coordinates
    try {
      const response = await fetch(`/api/maps/proxy?placeId=${prediction.place_id}`)

      if (!response.ok) {
        throw new Error("Failed to fetch place details")
      }

      const data = await response.json()

      if (data.result?.geometry?.location) {
        const { lat, lng } = data.result.geometry.location
        onChange(prediction.description, lat, lng)
      }
    } catch (err) {
      console.error("Error fetching place details:", err)
    }
  }

  // Handle clear button
  const handleClear = () => {
    setInputValue("")
    onChange("", undefined, undefined)
    setPredictions([])
    setShowPredictions(false)
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  // Close predictions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        predictionsRef.current &&
        !predictionsRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowPredictions(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="pl-10 pr-10 border-purple-200 focus:border-purple-500 focus:ring-purple-500"
          onFocus={() => {
            if (debouncedValue.length >= 3 && predictions.length > 0) {
              setShowPredictions(true)
            }
          }}
        />
        {inputValue && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3 py-0 text-gray-500 hover:text-gray-700"
            onClick={handleClear}
          >
            ×
          </Button>
        )}
      </div>

      {/* Predictions dropdown */}
      {showPredictions && predictions.length > 0 && (
        <div
          ref={predictionsRef}
          className="absolute z-50 mt-1 w-full rounded-md border border-purple-200 bg-white shadow-lg"
        >
          <ul className="max-h-60 overflow-auto py-1 text-base">
            {predictions.map((prediction) => (
              <button
                key={prediction.place_id}
                type="button"
                className="w-full text-left cursor-pointer px-4 py-2 hover:bg-purple-50 active:bg-purple-100"
                onClick={() => selectPrediction(prediction)}
              >
                {prediction.description}
              </button>
            ))}
          </ul>
        </div>
      )}

      {isLoading && (
        <div className="mt-2 flex items-center text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading address suggestions...
        </div>
      )}

      {error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <p className="mt-1 text-xs text-gray-500">Enter a location for your plan</p>
    </div>
  )
}
