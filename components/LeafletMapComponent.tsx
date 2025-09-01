"use client"

import { useEffect, useRef, useState } from "react"
import type { Plan } from "@/lib/types"
import { Loader2 } from "lucide-react"

interface LeafletMapComponentProps {
  plans: Plan[]
  userLocation: { lat: number; lng: number } | null
  onPlanClick: (plan: Plan) => void
  getCategoryStyle?: (category: string) => { color: string; emoji: string }
  normalizeCategory?: (category: string | null) => string
  distanceFilter?: number | null // Add this prop
}

export default function LeafletMapComponent({
  plans,
  userLocation,
  onPlanClick,
  getCategoryStyle,
  normalizeCategory,
  distanceFilter,
}: LeafletMapComponentProps) {
  const mapRef = useRef<any>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [leafletLoaded, setLeafletLoaded] = useState(false)
  const markersRef = useRef<{ [id: string]: any }>({})
  const userMarkerRef = useRef<any>(null)
  const userCircleRef = useRef<any>(null)
  const [preciseLocation, setPreciseLocation] = useState<{ lat: number; lng: number } | null>(null)

  // Default category style function if not provided
  const getDefaultCategoryStyle = (category: string) => {
    return { color: "#3B82F6", emoji: "📍" }
  }

  // Default category normalizer if not provided
  const defaultNormalizeCategory = (category: string | null) => {
    return category || "Other"
  }

  // Use provided functions or defaults
  const getCategoryStyleFn = getCategoryStyle || getDefaultCategoryStyle
  const normalizeCategoryFn = normalizeCategory || defaultNormalizeCategory

  // Load Leaflet from CDN
  useEffect(() => {
    if (typeof window === "undefined") return
    if (window.L) {
      setLeafletLoaded(true)
      return
    }

    // Add Leaflet CSS
    const linkElement = document.createElement("link")
    linkElement.rel = "stylesheet"
    linkElement.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    linkElement.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
    linkElement.crossOrigin = ""
    document.head.appendChild(linkElement)

    // Add Leaflet JS
    const scriptElement = document.createElement("script")
    scriptElement.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
    scriptElement.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
    scriptElement.crossOrigin = ""
    scriptElement.onload = () => {
      // Fix Leaflet icon issues
      if (window.L) {
        delete (window.L.Icon.Default.prototype as any)._getIconUrl
        window.L.Icon.Default.mergeOptions({
          iconRetinaUrl: "/leaflet/marker-icon-2x.png",
          iconUrl: "/leaflet/marker-icon.png",
          shadowUrl: "/leaflet/marker-shadow.png",
        })
        setLeafletLoaded(true)
      }
    }
    document.head.appendChild(scriptElement)

    return () => {
      // Clean up
      document.head.removeChild(linkElement)
      document.head.removeChild(scriptElement)
    }
  }, [])

  // Get precise location
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return

    // Try to get high accuracy location with better options
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const precisePos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }
        console.log("Got precise location:", precisePos)
        setPreciseLocation(precisePos)
      },
      (error) => {
        console.log("High accuracy geolocation error:", error)
        // Fall back to the provided userLocation if available
        if (userLocation) {
          setPreciseLocation(userLocation)
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    )
  }, [userLocation])

  // Initialize map
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current || !window.L) return

    // Create map if it doesn't exist
    if (!mapRef.current) {
      const map = window.L.map(mapContainerRef.current, {
        center: [37.7749, -122.4194], // Default to San Francisco
        zoom: 15, // Higher initial zoom
        zoomControl: false,
        attributionControl: false,
      })

      // Use OpenStreetMap tiles without any filters
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        subdomains: "abc",
        maxZoom: 19,
      }).addTo(map)

      // Add zoom control to bottom left
      window.L.control.zoom({ position: "bottomleft" }).addTo(map)

      // Add attribution control to bottom left
      window.L.control.attribution({ position: "bottomleft" }).addTo(map)

      mapRef.current = map
      setIsLoading(false)
    }

    // Cleanup function
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [leafletLoaded])

  // Add user location marker
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || !window.L) return

    // Use precise location if available, otherwise fall back to userLocation
    const locationToUse = preciseLocation || userLocation

    if (!locationToUse) return

    // Remove existing user marker and circle
    if (userMarkerRef.current) {
      userMarkerRef.current.remove()
      userMarkerRef.current = null
    }

    if (userCircleRef.current) {
      userCircleRef.current.remove()
      userCircleRef.current = null
    }

    // Create custom user location icon
    const userIcon = window.L.divIcon({
      className: "user-location-marker",
      html: `
      <div class="user-marker-outer">
        <div class="user-marker-inner"></div>
      </div>
    `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    })

    // Add user marker
    userMarkerRef.current = window.L.marker([locationToUse.lat, locationToUse.lng], {
      icon: userIcon,
      zIndexOffset: 1000,
    }).addTo(mapRef.current)

    // Add pulsing circle around user location
    userCircleRef.current = window.L.circle([locationToUse.lat, locationToUse.lng], {
      color: "#A855F7", // Brighter purple
      fillColor: "#A855F7",
      fillOpacity: 0.2,
      radius: 100, // Smaller radius for more precision
      weight: 2,
    }).addTo(mapRef.current)

    // IMPORTANT: Force center map on user location with higher zoom level
    // This should happen immediately when the location is available
    setTimeout(() => {
      mapRef.current.setView([locationToUse.lat, locationToUse.lng], 16, {
        animate: true,
        duration: 1,
      })
    }, 100)
  }, [leafletLoaded, userLocation, preciseLocation])

  // Add plan markers
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || !plans.length || !window.L) return

    // Clear existing markers
    Object.values(markersRef.current).forEach((marker) => marker.remove())
    markersRef.current = {}

    // Create bounds to fit all markers
    const bounds = window.L.latLngBounds([])

    // Add markers for each plan
    plans.forEach((plan) => {
      if (!plan.latitude || !plan.longitude) return

      const lat = typeof plan.latitude === "string" ? Number.parseFloat(plan.latitude) : Number(plan.latitude)
      const lng = typeof plan.longitude === "string" ? Number.parseFloat(plan.longitude) : Number(plan.longitude)

      if (isNaN(lat) || isNaN(lng)) return

      // Apply distance filter if provided
      if (distanceFilter && userLocation) {
        const distance = calculateDistance(userLocation.lat, userLocation.lng, lat, lng)
        if (distance > distanceFilter) {
          return // Skip this plan if it's too far
        }
      }

      const category = normalizeCategoryFn(plan.category)
      const style = getCategoryStyleFn(category)

      // Create custom marker icon
      const markerIcon = window.L.divIcon({
        className: "plan-marker",
        html: `
        <div class="marker-container" style="background-color: ${style.color}">
          <span>${style.emoji}</span>
        </div>
      `,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36],
      })

      // Create marker
      const marker = window.L.marker([lat, lng], { icon: markerIcon }).addTo(mapRef.current)

      // Create popup content
      const popupContent = `
  <div class="plan-popup">
    <h3 class="plan-title">${plan.title}</h3>
    <p class="plan-location">${plan.location}</p>
    <p class="plan-time">
      ${new Date(plan.time).toLocaleDateString()} at 
      ${new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </p>
    <div class="plan-category">
      <span class="category-badge" style="background-color: ${style.color}">
        ${style.emoji} ${category}
      </span>
    </div>
    <button class="view-details-btn hover:bg-[#9333EA] transition-colors duration-200 shadow-md hover:shadow-lg">
      View Details
    </button>
  </div>
`

      // Store the current view state before opening popup
      let savedZoom = 0
      let savedCenter = null

      // Create popup with options to prevent zoom reset
      const popup = window.L.popup({
        className: "custom-popup",
        closeButton: true,
        autoClose: true,
        closeOnEscapeKey: true,
        closeOnClick: true,
        autoPan: false, // Prevent auto-panning
      }).setContent(popupContent)

      // Add popup to marker
      marker.bindPopup(popup)

      // Save the current view state when popup opens
      marker.on("click", () => {
        savedZoom = mapRef.current.getZoom()
        savedCenter = mapRef.current.getCenter()
      })

      // Restore the view state when popup closes
      mapRef.current.on("popupclose", () => {
        if (savedZoom && savedCenter) {
          // Use a timeout to ensure this happens after the default behavior
          setTimeout(() => {
            mapRef.current.setView(savedCenter, savedZoom, { animate: false })
          }, 10)
        }
      })

      // Add click handler for the "View Details" button
      marker.on("popupopen", () => {
        setTimeout(() => {
          const button = document.querySelector(`.view-details-btn[data-plan-id="${plan.id}"]`)
          if (button) {
            button.addEventListener("click", () => {
              onPlanClick(plan)
              marker.closePopup()
            })
          }
        }, 10)
      })

      // Store marker reference
      markersRef.current[plan.id] = marker

      // Extend bounds to include this marker
      bounds.extend([lat, lng])
    })

    // Add user location to bounds if available
    const locationToUse = preciseLocation || userLocation
    if (locationToUse) {
      bounds.extend([locationToUse.lat, locationToUse.lng])
    }
  }, [
    leafletLoaded,
    plans,
    mapRef.current,
    getCategoryStyleFn,
    normalizeCategoryFn,
    onPlanClick,
    preciseLocation,
    userLocation,
    distanceFilter,
  ])

  // Function to calculate distance between two coordinates in kilometers
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371 // Radius of the Earth in kilometers
    const dLat = deg2rad(lat2 - lat1)
    const dLon = deg2rad(lon2 - lon1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const distance = R * c // Distance in kilometers
    return distance
  }

  // Function to convert degrees to radians
  const deg2rad = (deg: number): number => {
    return deg * (Math.PI / 180)
  }

  return (
    <div className="h-full w-full relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
          <Loader2 className="h-10 w-10 animate-spin text-purple-500" />
          <span className="ml-2 text-lg font-medium text-purple-600">Loading map...</span>
        </div>
      )}
      <div ref={mapContainerRef} className="h-full w-full z-0" />

      <style jsx global>{`
  /* Purple/Lavender themed map */
  .leaflet-container {
    background-color: #f5f0fa !important; /* Light lavender background */
  }

  /* Custom styling for map panes */
  .leaflet-pane {
    z-index: 1 !important;
  }
  
  .user-location-marker {
    background: transparent;
    border: none;
  }
  
  .user-marker-outer {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background-color: rgba(168, 85, 247, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    animation: pulse 2s infinite;
  }
  
  .user-marker-inner {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background-color: rgb(168, 85, 247);
    border: 2px solid white;
  }
  
  .plan-marker {
    background: transparent;
    border: none;
  }
  
  .marker-container {
    width: 36px;
    height: 36px;
    border-radius: 50% 50% 50% 0;
    background-image: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.1) 100%);
    transform: rotate(-45deg);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 0 2px rgba(255,255,255,0.5), 0 4px 6px rgba(0,0,0,0.1);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  
  .marker-container:hover {
    transform: rotate(-45deg) scale(1.1);
    box-shadow: 0 0 0 3px rgba(255,255,255,0.7), 0 8px 16px rgba(0,0,0,0.2);
  }
  
  .marker-container span {
    transform: rotate(45deg);
    font-size: 16px;
  }
  
  .custom-popup {
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
    border: none;
  }
  
  .custom-popup .leaflet-popup-content-wrapper {
    border-radius: 12px;
    padding: 0;
    overflow: hidden;
    background-color: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }
  
  .custom-popup .leaflet-popup-content {
    margin: 0;
    width: 250px !important;
  }
  
  .custom-popup .leaflet-popup-tip {
    background-color: rgba(255, 255, 255, 0.95);
  }
  
  .plan-popup {
    padding: 16px;
  }
  
  .plan-title {
    font-weight: 600;
    font-size: 16px;
    color: #1F2937;
    margin-bottom: 4px;
  }
  
  .plan-location {
    font-size: 14px;
    color: #4B5563;
    margin-bottom: 8px;
  }
  
  .plan-time {
    font-size: 12px;
    color: #6B7280;
    margin-bottom: 12px;
  }
  
  .plan-category {
    margin-bottom: 12px;
  }
  
  .category-badge {
    display: inline-flex;
    align-items: center;
    padding: 4px 8px;
    border-radius: 9999px;
    font-size: 12px;
    color: white;
    font-weight: 500;
  }
  
  .view-details-btn {
    display: block;
    width: 100%;
    padding: 8px 0;
    background-color: #A855F7;
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  
  .view-details-btn:hover {
    background-color: #9333EA;
  }
  
  /* Style the zoom controls with glassmorphism */
  .leaflet-control-zoom {
    border: none !important;
    margin-left: 15px !important;
    margin-bottom: 15px !important;
  }

  .leaflet-control-zoom a {
    background-color: rgba(255, 255, 255, 0.7) !important;
    backdrop-filter: blur(10px) !important;
    -webkit-backdrop-filter: blur(10px) !important;
    color: #8B5CF6 !important;
    border-radius: 4px !important;
    margin-bottom: 5px !important;
    border: 1px solid rgba(255, 255, 255, 0.2) !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1) !important;
  }

  .leaflet-control-zoom a:hover {
    background-color: rgba(255, 255, 255, 0.8) !important;
    color: #7C3AED !important;
  }

  /* Style the attribution control with glassmorphism */
  .leaflet-control-attribution {
    background-color: rgba(255, 255, 255, 0.7) !important;
    backdrop-filter: blur(10px) !important;
    -webkit-backdrop-filter: blur(10px) !important;
    color: #6B7280 !important;
    margin-left: 15px !important;
    margin-bottom: 15px !important;
    border-radius: 4px !important;
    padding: 2px 5px !important;
    border: 1px solid rgba(255, 255, 255, 0.2) !important;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
  }

  .leaflet-control-attribution a {
    color: #8B5CF6 !important;
  }
  
  /* Custom pulse animation with purple */
  @keyframes pulse {
    0% {
      transform: scale(0.95);
      box-shadow: 0 0 0 0 rgba(168, 85, 247, 0.7);
    }
    
    70% {
      transform: scale(1.1);
      box-shadow: 0 0 0 10px rgba(168, 85, 247, 0);
    }
    
    100% {
      transform: scale(0.95);
      box-shadow: 0 0 0 0 rgba(168, 85, 247, 0);
    }
  }

  /* Glassmorphism effect for map controls */
  .bg-glass {
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    background-color: rgba(255, 255, 255, 0.3);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 8px;
  }

  .location-permission-control {
    padding: 5px;
  }
`}</style>
    </div>
  )
}

// Add type definition for Leaflet
declare global {
  interface Window {
    L: any
  }
}
