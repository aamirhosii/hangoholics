"use client"

import { useEffect, useRef, useState } from "react"
import type { Plan } from "@/lib/types"
import { Loader2 } from "lucide-react"

interface LeafletMapProps {
  plans: Plan[]
  onPlanClick: (plan: Plan) => void
}

export default function LeafletMap({ plans, onPlanClick }: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [map, setMap] = useState<any>(null)
  const [markers, setMarkers] = useState<any[]>([])
  const [userMarker, setUserMarker] = useState<any>(null)
  const [hoveredMarkerId, setHoveredMarkerId] = useState<string | null>(null)

  // Load Leaflet CSS and JS
  useEffect(() => {
    if (typeof window === "undefined") return
    if (document.getElementById("leaflet-css")) return

    // Add Leaflet CSS
    const link = document.createElement("link")
    link.id = "leaflet-css"
    link.rel = "stylesheet"
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    link.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
    link.crossOrigin = ""
    document.head.appendChild(link)

    // Add Leaflet JS
    const script = document.createElement("script")
    script.id = "leaflet-js"
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
    script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
    script.crossOrigin = ""
    script.onload = () => {
      setMapLoaded(true)
    }
    document.head.appendChild(script)

    return () => {
      // Clean up
      const cssLink = document.getElementById("leaflet-css")
      const jsScript = document.getElementById("leaflet-js")
      if (cssLink) document.head.removeChild(cssLink)
      if (jsScript) document.head.removeChild(jsScript)
    }
  }, [])

  // Initialize map when Leaflet is loaded
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !window.L) return

    // Create map instance with custom styling
    const mapInstance = window.L.map(mapRef.current, {
      center: [40.7128, -74.006], // Default to NYC
      zoom: 12,
      zoomControl: false, // We'll add custom zoom controls
      attributionControl: false, // Hide attribution for cleaner look
    })

    // Use standard OpenStreetMap tiles without filters
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      subdomains: "abc",
      maxZoom: 19,
    }).addTo(mapInstance)

    // Add zoom control to bottom right
    window.L.control
      .zoom({
        position: "bottomright",
      })
      .addTo(mapInstance)

    // Add custom CSS for map styling
    const style = document.createElement("style")
    style.textContent = `
      .leaflet-container {
        background: #f5f0fa;
        border-radius: 16px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      }
      .leaflet-control-zoom {
        border: none !important;
        margin-right: 20px !important;
        margin-bottom: 80px !important;
      }
      .leaflet-control-zoom a {
        background-color: white !important;
        color: #8B5CF6 !important;
        border: none !important;
        width: 36px !important;
        height: 36px !important;
        line-height: 36px !important;
        border-radius: 50% !important;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
        margin-bottom: 8px !important;
        transition: all 0.2s ease !important;
      }
      .leaflet-control-zoom a:hover {
        background-color: #F5F3FF !important;
        transform: translateY(-1px) !important;
        box-shadow: 0 6px 8px -1px rgba(0, 0, 0, 0.1), 0 3px 5px -1px rgba(0, 0, 0, 0.06) !important;
      }
      .custom-marker {
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
      }
      .custom-marker:hover {
        transform: scale(1.2);
        z-index: 1000 !important;
      }
      .custom-popup .leaflet-popup-content-wrapper {
        background: white;
        border-radius: 12px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        padding: 0;
        overflow: hidden;
      }
      .custom-popup .leaflet-popup-content {
        margin: 0;
        padding: 12px;
        width: 220px !important;
      }
      .custom-popup .leaflet-popup-tip {
        background: white;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }
      .custom-popup .leaflet-popup-close-button {
        color: #6B7280;
        font-size: 18px;
        padding: 8px;
        font-weight: normal;
      }
      .custom-popup .leaflet-popup-close-button:hover {
        color: #111827;
        background: none;
      }
      .plan-popup-title {
        font-weight: 600;
        font-size: 14px;
        color: #111827;
        margin-bottom: 4px;
      }
      .plan-popup-location {
        font-size: 12px;
        color: #6B7280;
        margin-bottom: 8px;
      }
      .plan-popup-time {
        font-size: 12px;
        color: #6B7280;
        margin-bottom: 8px;
      }
      .plan-popup-category {
        display: inline-block;
        font-size: 11px;
        padding: 2px 8px;
        border-radius: 9999px;
        margin-bottom: 8px;
      }
      .plan-popup-button {
        display: block;
        width: 100%;
        padding: 6px 0;
        background-color: #8B5CF6;
        color: white;
        font-size: 12px;
        font-weight: 500;
        text-align: center;
        border-radius: 6px;
        border: none;
        cursor: pointer;
        transition: background-color 0.2s ease;
      }
      .plan-popup-button:hover {
        background-color: #7C3AED;
      }
      .user-location-pulse {
        border-radius: 50%;
        box-shadow: 0 0 0 rgba(139, 92, 246, 0.4);
        animation: leaflet-pulse 2s infinite;
      }
      @keyframes leaflet-pulse {
        0% {
          box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.4);
        }
        70% {
          box-shadow: 0 0 0 20px rgba(139, 92, 246, 0);
        }
        100% {
          box-shadow: 0 0 0 0 rgba(139, 92, 246, 0);
        }
      }
    `
    document.head.appendChild(style)

    // Try to get user location
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { longitude, latitude } = position.coords
        mapInstance.setView([latitude, longitude], 13)

        // Add user location marker with pulsing effect
        const userIcon = window.L.divIcon({
          className: "user-location-marker",
          html: `
            <div class="relative">
              <div class="w-6 h-6 rounded-full bg-purple-500 opacity-20 user-location-pulse"></div>
              <div class="absolute top-1 left-1 w-4 h-4 rounded-full bg-purple-600 border-2 border-white"></div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        })

        const marker = window.L.marker([latitude, longitude], { icon: userIcon }).addTo(mapInstance)
        setUserMarker(marker)
      },
      () => {
        console.log("Unable to get user location")
      },
    )

    setMap(mapInstance)

    return () => {
      if (mapInstance) {
        mapInstance.remove()
      }
    }
  }, [mapLoaded])

  // Get category color for markers
  const getCategoryColor = (category: string): string => {
    switch (category) {
      case "Social":
        return "#10B981" // green-500
      case "Sports":
        return "#3B82F6" // blue-500
      case "Food":
        return "#F59E0B" // amber-500
      case "Entertainment":
        return "#EC4899" // pink-500
      case "Education":
        return "#6366F1" // indigo-500
      case "Business":
        return "#64748B" // slate-500
      case "Travel":
        return "#10B981" // emerald-500
      case "Video Games":
        return "#06B6D4" // cyan-500
      case "Outdoors":
        return "#84CC16" // lime-500
      case "Arts & Culture":
        return "#F43F5E" // rose-500
      case "Nightlife":
        return "#0EA5E9" // sky-500
      case "Health & Wellness":
        return "#14B8A6" // teal-500
      case "Technology":
        return "#2563EB" // blue-600
      case "Community":
        return "#F97316" // orange-500
      default:
        return "#9CA3AF" // gray-400
    }
  }

  // Get emoji for category
  const getCategoryEmoji = (category: string): string => {
    switch (category) {
      case "Social":
        return "🎉"
      case "Sports":
        return "🏀"
      case "Food":
        return "🍔"
      case "Entertainment":
        return "🎵"
      case "Education":
        return "📚"
      case "Business":
        return "💼"
      case "Travel":
        return "✈️"
      case "Video Games":
        return "🎮"
      case "Outdoors":
        return "🏞️"
      case "Arts & Culture":
        return "🎨"
      case "Nightlife":
        return "🌃"
      case "Health & Wellness":
        return "🧘"
      case "Technology":
        return "💻"
      case "Community":
        return "👥"
      default:
        return "📌"
    }
  }

  // Add markers for plans when map is ready
  useEffect(() => {
    if (!map || !window.L) return

    // Clear existing markers
    markers.forEach((marker) => marker.remove())

    // Create new markers
    const newMarkers = plans
      .map((plan) => {
        if (!plan.latitude || !plan.longitude) return null

        const lat = Number(plan.latitude)
        const lng = Number(plan.longitude)

        if (isNaN(lat) || isNaN(lng)) return null

        const color = getCategoryColor(plan.category || "Other")
        const emoji = getCategoryEmoji(plan.category || "Other")

        // Create custom icon with hover effect
        const icon = window.L.divIcon({
          className: `custom-marker ${hoveredMarkerId === plan.id ? "hovered" : ""}`,
          html: `
            <div class="relative" data-plan-id="${plan.id}">
              <div class="w-10 h-10 rounded-full flex items-center justify-center transform -rotate-45" 
                   style="background-color: ${color}; box-shadow: 0 4px 6px rgba(0,0,0,0.1), 0 0 0 2px rgba(255,255,255,0.5);">
                <span class="text-white text-lg transform rotate-45">${emoji}</span>
              </div>
              <div class="absolute -bottom-1 left-2 w-6 h-2 bg-black opacity-20 rounded-full blur-sm"></div>
            </div>
          `,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        })

        // Create marker
        const marker = window.L.marker([lat, lng], { icon, riseOnHover: true }).addTo(map)

        // Create popup content
        const popupContent = document.createElement("div")
        popupContent.innerHTML = `
          <div class="plan-popup-title">${plan.title}</div>
          <div class="plan-popup-location">${plan.location || "No location specified"}</div>
          <div class="plan-popup-time">
            ${new Date(plan.time).toLocaleDateString()} at 
            ${new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
          <div class="plan-popup-category" style="background-color: ${color}20; color: ${color};">
            ${emoji} ${plan.category || "Other"}
          </div>
          <button class="plan-popup-button">View Details</button>
        `

        // Create popup with custom class
        const popup = window.L.popup({
          className: "custom-popup",
          closeButton: true,
          autoClose: true,
          closeOnEscapeKey: true,
          closeOnClick: true,
          offset: [0, -10],
        }).setContent(popupContent)

        // Add popup to marker
        marker.bindPopup(popup)

        // Add event listeners
        marker.on("click", () => {
          // Find the button and add click handler
          setTimeout(() => {
            const button = document.querySelector(".plan-popup-button")
            if (button) {
              button.addEventListener("click", (e) => {
                e.preventDefault()
                e.stopPropagation()
                onPlanClick(plan)
                marker.closePopup()
              })
            }
          }, 10)
        })

        // Add hover effect
        marker.on("mouseover", () => {
          setHoveredMarkerId(plan.id)
          marker.getElement()?.classList.add("hovered")
        })

        marker.on("mouseout", () => {
          setHoveredMarkerId(null)
          marker.getElement()?.classList.remove("hovered")
        })

        return marker
      })
      .filter(Boolean) as any[]

    setMarkers(newMarkers)

    // Fit map to markers if there are any
    if (newMarkers.length > 0) {
      const group = window.L.featureGroup(newMarkers)
      map.fitBounds(group.getBounds().pad(0.1))
    }

    // Clean up markers on unmount
    return () => {
      newMarkers.forEach((marker) => marker.remove())
    }
  }, [map, plans, onPlanClick, hoveredMarkerId])

  if (!mapLoaded) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gray-100 rounded-2xl">
        <div className="relative">
          <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
          <div className="absolute inset-0 h-10 w-10 rounded-full bg-purple-600 opacity-20 animate-ping"></div>
        </div>
      </div>
    )
  }

  return <div ref={mapRef} className="h-full w-full rounded-2xl overflow-hidden" />
}
