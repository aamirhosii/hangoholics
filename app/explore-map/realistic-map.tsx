"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { MapPin, Navigation, Search, Plus, Minus, Layers } from "lucide-react"
import type { Plan } from "@/lib/types"
import { Button } from "@/components/ui/button"

interface RealisticMapProps {
  plans: Plan[]
  onPlanClick: (plan: Plan) => void
}

export function RealisticMap({ plans, onPlanClick }: RealisticMapProps) {
  const [userPosition, setUserPosition] = useState<{ x: number; y: number } | null>(null)
  const [mapCenter, setMapCenter] = useState({ x: 50, y: 50 }) // Center of the map (%)
  const [zoom, setZoom] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [activePopup, setActivePopup] = useState<string | null>(null)
  const [mapStyle, setMapStyle] = useState<"standard" | "satellite" | "dark">("standard")
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Try to get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          // We don't actually use real coordinates, just set a position
          setUserPosition({ x: 50, y: 50 })
        },
        () => {
          console.log("Geolocation permission denied")
        },
      )
    }
  }, [])

  // Draw the map
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Set canvas dimensions
    canvas.width = canvas.clientWidth
    canvas.height = canvas.clientHeight

    // Clear canvas
    ctx.fillStyle = mapStyle === "dark" ? "#121212" : "#f8f9fa"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw grid (streets)
    const gridSize = 50 * zoom
    const offsetX = (mapCenter.x % 100) * zoom
    const offsetY = (mapCenter.y % 100) * zoom

    // Draw main streets
    ctx.strokeStyle = mapStyle === "dark" ? "#333" : "#ddd"
    ctx.lineWidth = 2

    // Horizontal streets
    for (let y = -offsetY; y < canvas.height; y += gridSize) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(canvas.width, y)
      ctx.stroke()
    }

    // Vertical streets
    for (let x = -offsetX; x < canvas.width; x += gridSize) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.stroke()
    }

    // Draw secondary streets
    ctx.strokeStyle = mapStyle === "dark" ? "#222" : "#eee"
    ctx.lineWidth = 1

    // Horizontal secondary streets
    for (let y = -offsetY + gridSize / 2; y < canvas.height; y += gridSize) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(canvas.width, y)
      ctx.stroke()
    }

    // Vertical secondary streets
    for (let x = -offsetX + gridSize / 2; x < canvas.width; x += gridSize) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.stroke()
    }

    // Draw some random blocks (buildings)
    ctx.fillStyle = mapStyle === "dark" ? "#2a2a2a" : "#e9e9e9"

    const seed = 12345 // Consistent seed for random generation
    const pseudoRandom = (x: number, y: number) => {
      const val = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453
      return val - Math.floor(val)
    }

    for (let x = -offsetX; x < canvas.width; x += gridSize) {
      for (let y = -offsetY; y < canvas.height; y += gridSize) {
        // Only draw some blocks
        if (pseudoRandom(x, y) > 0.7) {
          const blockSize = gridSize * 0.7
          const blockX = x + (gridSize - blockSize) / 2
          const blockY = y + (gridSize - blockSize) / 2

          ctx.fillRect(blockX, blockY, blockSize, blockSize)
        }
      }
    }

    // Draw some parks
    ctx.fillStyle = mapStyle === "dark" ? "#1e3a1e" : "#c8e6c9"

    for (let x = -offsetX; x < canvas.width; x += gridSize * 3) {
      for (let y = -offsetY; y < canvas.height; y += gridSize * 3) {
        // Only draw some parks
        if (pseudoRandom(x + 100, y + 100) > 0.8) {
          const parkSize = gridSize * 1.5
          const parkX = x + gridSize / 2
          const parkY = y + gridSize / 2

          ctx.beginPath()
          ctx.ellipse(parkX, parkY, parkSize / 2, parkSize / 2, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    // Draw some water
    ctx.fillStyle = mapStyle === "dark" ? "#1a3a5a" : "#bbdefb"

    for (let x = -offsetX; x < canvas.width; x += gridSize * 5) {
      for (let y = -offsetY; y < canvas.height; y += gridSize * 5) {
        // Only draw some water
        if (pseudoRandom(x + 200, y + 200) > 0.85) {
          const waterWidth = gridSize * 3 * pseudoRandom(x, y + 50)
          const waterHeight = gridSize * 2 * pseudoRandom(x + 50, y)
          const waterX = x + gridSize
          const waterY = y + gridSize

          ctx.beginPath()
          ctx.ellipse(waterX, waterY, waterWidth, waterHeight, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    // Draw main roads
    ctx.strokeStyle = mapStyle === "dark" ? "#555" : "#aaa"
    ctx.lineWidth = 6

    // Draw a few main roads
    const mainRoadOffsetX = -offsetX + canvas.width / 2
    const mainRoadOffsetY = -offsetY + canvas.height / 2

    // Horizontal main road
    ctx.beginPath()
    ctx.moveTo(0, mainRoadOffsetY)
    ctx.lineTo(canvas.width, mainRoadOffsetY)
    ctx.stroke()

    // Vertical main road
    ctx.beginPath()
    ctx.moveTo(mainRoadOffsetX, 0)
    ctx.lineTo(mainRoadOffsetX, canvas.height)
    ctx.stroke()

    // Draw road markings
    ctx.strokeStyle = mapStyle === "dark" ? "#777" : "#fff"
    ctx.lineWidth = 1
    ctx.setLineDash([10, 10])

    // Horizontal road markings
    ctx.beginPath()
    ctx.moveTo(0, mainRoadOffsetY)
    ctx.lineTo(canvas.width, mainRoadOffsetY)
    ctx.stroke()

    // Vertical road markings
    ctx.beginPath()
    ctx.moveTo(mainRoadOffsetX, 0)
    ctx.lineTo(mainRoadOffsetX, canvas.height)
    ctx.stroke()

    ctx.setLineDash([])

    // Draw some labels
    ctx.font = "12px Arial"
    ctx.fillStyle = mapStyle === "dark" ? "#aaa" : "#666"
    ctx.textAlign = "center"

    // Street names
    const streets = ["Main St", "Oak Ave", "Pine Rd", "Maple Dr", "Cedar Ln", "Elm St", "Park Ave"]

    // Horizontal street names
    for (let y = -offsetY; y < canvas.height; y += gridSize * 2) {
      const streetIndex = Math.floor(Math.abs(y / gridSize) % streets.length)
      ctx.fillText(streets[streetIndex], canvas.width / 2, y - 5)
    }

    // Vertical street names
    ctx.textAlign = "left"
    for (let x = -offsetX; x < canvas.width; x += gridSize * 2) {
      const streetIndex = Math.floor(Math.abs(x / gridSize) % streets.length)
      ctx.save()
      ctx.translate(x + 5, canvas.height / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText(streets[(streetIndex + 3) % streets.length], 0, 0)
      ctx.restore()
    }

    // Draw some POIs (points of interest)
    const pois = [
      { name: "City Park", x: canvas.width * 0.3, y: canvas.height * 0.4 },
      { name: "Downtown", x: canvas.width * 0.5, y: canvas.height * 0.5 },
      { name: "Shopping Mall", x: canvas.width * 0.7, y: canvas.height * 0.3 },
      { name: "University", x: canvas.width * 0.2, y: canvas.height * 0.7 },
      { name: "Hospital", x: canvas.width * 0.8, y: canvas.height * 0.6 },
    ]

    pois.forEach((poi) => {
      ctx.font = "bold 12px Arial"
      ctx.fillStyle = mapStyle === "dark" ? "#ccc" : "#333"
      ctx.textAlign = "center"
      ctx.fillText(poi.name, poi.x, poi.y)
    })
  }, [mapCenter, zoom, mapStyle])

  // Handle map dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX, y: e.clientY })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return

    const dx = (e.clientX - dragStart.x) * 0.1 * zoom
    const dy = (e.clientY - dragStart.y) * 0.1 * zoom

    setMapCenter((prev) => ({
      x: Math.max(0, Math.min(100, prev.x - dx)),
      y: Math.max(0, Math.min(100, prev.y - dy)),
    }))

    setDragStart({ x: e.clientX, y: e.clientY })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // Handle zoom
  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 2))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5))
  }

  // Center map on user
  const centerOnUser = () => {
    if (userPosition) {
      setMapCenter({ x: 50, y: 50 })
    }
  }

  // Get color for category
  const getCategoryColor = (category: string): string => {
    switch (category) {
      case "Social":
        return "#CDB4DB"
      case "Sports":
        return "#16A34A"
      case "Food":
        return "#EAB308"
      case "Entertainment":
        return "#DC2626"
      case "Education":
        return "#3d3641"
      case "Business":
        return "#0891B2"
      case "Travel":
        return "#D97706"
      case "Video Games":
        return "#7C3AED"
      default:
        return "#6B7280"
    }
  }

  // Generate random positions for plans
  const getPlanPosition = (plan: Plan) => {
    // Use plan ID to generate a consistent position
    const hash = plan.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)

    return {
      x: 20 + (hash % 60), // Between 20% and 80% of width
      y: 20 + ((hash * 13) % 60), // Between 20% and 80% of height
    }
  }

  // Toggle map style
  const toggleMapStyle = () => {
    setMapStyle((prev) => {
      if (prev === "standard") return "satellite"
      if (prev === "satellite") return "dark"
      return "standard"
    })
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Map canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      {/* User location marker */}
      {userPosition && (
        <div
          className="absolute z-20 transform -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${userPosition.x}%`,
            top: `${userPosition.y}%`,
          }}
        >
          <div className="w-6 h-6 rounded-full bg-purple-600 border-2 border-white shadow-lg flex items-center justify-center animate-pulse">
            <div className="w-2 h-2 rounded-full bg-white"></div>
          </div>
        </div>
      )}

      {/* Plan markers */}
      {plans.map((plan) => {
        const position = getPlanPosition(plan)
        const isActive = activePopup === plan.id

        return (
          <div
            key={plan.id}
            className="absolute z-10 transform -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${position.x}%`,
              top: `${position.y}%`,
            }}
          >
            {/* Marker */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold shadow-lg border-2 border-white cursor-pointer hover:scale-110 transition-transform"
              style={{ backgroundColor: getCategoryColor(plan.category) }}
              onClick={() => setActivePopup(isActive ? null : plan.id)}
            >
              <MapPin className="h-4 w-4" />
            </div>

            {/* Popup */}
            {isActive && (
              <div className="absolute z-30 bottom-full left-1/2 transform -translate-x-1/2 -translate-y-2 bg-white rounded-lg shadow-lg p-3 w-48">
                <h3 className="font-bold text-sm mb-1">{plan.title}</h3>
                <p className="text-xs text-gray-600 mb-1">{plan.location}</p>
                <p className="text-xs text-gray-600">
                  {new Date(plan.time).toLocaleDateString()} at{" "}
                  {new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                <button
                  className="mt-2 text-xs text-purple-600 font-medium cursor-pointer bg-transparent border-none p-0"
                  onClick={(e) => {
                    e.stopPropagation()
                    onPlanClick(plan)
                    setActivePopup(null)
                  }}
                >
                  View Details
                </button>
              </div>
            )}
          </div>
        )
      })}

      {/* Map controls */}
      <div className="absolute top-4 right-4 z-30 flex flex-col gap-2">
        <Button
          onClick={handleZoomIn}
          variant="default"
          size="icon"
          className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg h-8 w-8"
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          onClick={handleZoomOut}
          variant="default"
          size="icon"
          className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg h-8 w-8"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Button
          onClick={toggleMapStyle}
          variant="default"
          size="icon"
          className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg h-8 w-8 mt-2"
          title={`Switch to ${mapStyle === "standard" ? "satellite" : mapStyle === "satellite" ? "dark" : "standard"} view`}
        >
          <Layers className="h-4 w-4" />
        </Button>
      </div>

      {/* Search bar */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-30 w-64">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search locations..."
            className="w-full pl-8 pr-4 py-2 rounded-full border border-gray-300 shadow-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Center on user button */}
      {userPosition && (
        <div className="absolute bottom-20 right-4 z-30">
          <Button
            onClick={centerOnUser}
            variant="default"
            size="icon"
            className="bg-purple-600 hover:bg-purple-700 text-white h-12 w-12 rounded-full shadow-lg"
          >
            <Navigation className="h-6 w-6" />
          </Button>
        </div>
      )}

      {/* Map legend */}
      <div className="absolute bottom-20 left-4 z-30 bg-white/90 p-3 rounded-lg shadow-lg">
        <h4 className="text-sm font-medium mb-2">Categories</h4>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {["Social", "Sports", "Food", "Entertainment"].map((category) => (
            <div key={category} className="flex items-center">
              <div className="w-3 h-3 rounded-full mr-1" style={{ backgroundColor: getCategoryColor(category) }}></div>
              <span className="text-xs">{category}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
