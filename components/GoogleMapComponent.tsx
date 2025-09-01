"use client"

import { useEffect, useRef, useState } from "react"
import type { Plan } from "@/lib/types"
import { Loader2, MapPinOffIcon as MapOff } from "lucide-react"
import { useDebounce } from "@/hooks/use-debounce"

interface GoogleMapComponentProps {
  plans: Plan[]
  onPlanClick: (plan: Plan) => void
}

// Category colors for markers
const categoryColors: Record<string, string> = {
  Social: "#8b5cf6",
  Sports: "#10b981",
  Food: "#f59e0b",
  Entertainment: "#ec4899",
  Business: "#3b82f6",
  Education: "#6366f1",
  Other: "#6b7280",
}

export function GoogleMapComponent({ plans, onPlanClick }: GoogleMapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [map, setMap] = useState<any | null>(null)
  const [markers, setMarkers] = useState<any[]>([])
  const [infoWindow, setInfoWindow] = useState<any | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const debouncedSearchInput = useDebounce(searchInput, 500)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searchBox, setSearchBox] = useState<any | null>(null)
  const [mapError, setMapError] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [isLoadingKey, setIsLoadingKey] = useState(true)

  // Fetch the Maps API key from the server
  useEffect(() => {
    async function fetchApiKey() {
      try {
        setIsLoadingKey(true)
        const response = await fetch("/api/maps/key")
        if (!response.ok) {
          throw new Error("Failed to fetch Maps API key")
        }
        const data = await response.json()
        setApiKey(data.key)
      } catch (err) {
        console.error("Error fetching Maps API key:", err)
        setMapError("Failed to load Maps API key. Please try again later.")
      } finally {
        setIsLoadingKey(false)
      }
    }

    fetchApiKey()
  }, [])

  // Load Google Maps API
  useEffect(() => {
    if (typeof window === "undefined" || window.google?.maps || !apiKey || isLoadingKey) return

    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      initializeMap()
      return
    }

    // Load Google Maps script
    const script = document.createElement("script")
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initMap`
    script.async = true
    script.defer = true
    script.onerror = () => {
      console.error("Google Maps script failed to load")
      setMapError("Failed to load Google Maps. Please try again later.")
    }

    // Define the callback
    window.initMap = initializeMap

    document.head.appendChild(script)

    return () => {
      // Clean up
      window.initMap = undefined
      document.head.removeChild(script)
    }
  }, [apiKey])

  const initializeMap = () => {
    if (!mapRef.current || !window.google?.maps) return
    setMapLoaded(true)

    try {
      // Create map instance
      const mapInstance = new window.google.maps.Map(mapRef.current, {
        center: { lat: 40.7128, lng: -74.006 }, // Default to NYC
        zoom: 12,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
        ],
      })

      // Create info window for markers
      const infoWindowInstance = new window.google.maps.InfoWindow()

      // Try to get user's location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            }
            mapInstance.setCenter(userLocation)
          },
          () => {
            console.log("Geolocation permission denied")
          },
        )
      }

      // Create search box
      const input = document.getElementById("map-search-input") as HTMLInputElement
      if (input) {
        const searchBoxInstance = new window.google.maps.places.SearchBox(input)
        mapInstance.controls[window.google.maps.ControlPosition.TOP_LEFT].push(input)

        // Bias search results to current map viewport
        mapInstance.addListener("bounds_changed", () => {
          searchBoxInstance.setBounds(mapInstance.getBounds() as any)
        })

        // Listen for search results
        searchBoxInstance.addListener("places_changed", () => {
          const places = searchBoxInstance.getPlaces()
          if (!places || places.length === 0) return

          setSearchResults(places)

          // If only one result, center map on it
          if (places.length === 1) {
            const place = places[0]
            if (place.geometry?.location) {
              mapInstance.setCenter(place.geometry.location)
              mapInstance.setZoom(15)
            }
          }
        })

        setSearchBox(searchBoxInstance)
      }

      setMap(mapInstance)
      setInfoWindow(infoWindowInstance)
    } catch (error) {
      console.error("Error initializing map:", error)
      setMapError("Failed to initialize map. Please try again later.")
    }
  }

  // Initialize map when API is loaded
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !window.google?.maps) return

    try {
      // Create map instance
      const mapInstance = new window.google.maps.Map(mapRef.current, {
        center: { lat: 40.7128, lng: -74.006 }, // Default to NYC
        zoom: 12,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
        ],
      })

      // Create info window for markers
      const infoWindowInstance = new window.google.maps.InfoWindow()

      // Try to get user's location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            }
            mapInstance.setCenter(userLocation)
          },
          () => {
            console.log("Geolocation permission denied")
          },
        )
      }

      // Create search box
      const input = document.getElementById("map-search-input") as HTMLInputElement
      if (input) {
        const searchBoxInstance = new window.google.maps.places.SearchBox(input)
        mapInstance.controls[window.google.maps.ControlPosition.TOP_LEFT].push(input)

        // Bias search results to current map viewport
        mapInstance.addListener("bounds_changed", () => {
          searchBoxInstance.setBounds(mapInstance.getBounds() as any)
        })

        // Listen for search results
        searchBoxInstance.addListener("places_changed", () => {
          const places = searchBoxInstance.getPlaces()
          if (!places || places.length === 0) return

          setSearchResults(places)

          // If only one result, center map on it
          if (places.length === 1) {
            const place = places[0]
            if (place.geometry?.location) {
              mapInstance.setCenter(place.geometry.location)
              mapInstance.setZoom(15)
            }
          }
        })

        setSearchBox(searchBoxInstance)
      }

      setMap(mapInstance)
      setInfoWindow(infoWindowInstance)
    } catch (error) {
      console.error("Error initializing map:", error)
      setMapError("Failed to initialize map. Please try again later.")
    }
  }, [mapLoaded])

  // Add markers for plans when map is ready
  useEffect(() => {
    if (!map || !infoWindow || !window.google?.maps) return

    // Clear existing markers
    markers.forEach((marker) => marker.setMap(null))

    // Create new markers
    const newMarkers = plans
      .map((plan) => {
        if (!plan.latitude || !plan.longitude) return null

        const lat = Number(plan.latitude)
        const lng = Number(plan.longitude)

        if (isNaN(lat) || isNaN(lng)) return null

        // Create marker
        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map,
          title: plan.title,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: categoryColors[plan.category || "Other"],
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#FFFFFF",
            scale: 10,
          },
          animation: window.google.maps.Animation.DROP,
        })

        // Create info window content
        const contentString = `
        <div class="p-2 max-w-xs">
          <h3 class="font-bold text-sm">${plan.title}</h3>
          <p class="text-xs text-gray-600">${plan.location}</p>
          <p class="text-xs text-gray-500 mt-1">
            ${new Date(plan.time).toLocaleDateString()} at 
            ${new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
          <div class="mt-2">
            <button id="view-plan-${plan.id}" class="text-xs text-purple-600 font-medium">
              View Details
            </button>
          </div>
        </div>
      `

        // Add click listener to marker
        marker.addListener("click", () => {
          infoWindow.setContent(contentString)
          infoWindow.open(map, marker)

          // Add event listener to view details button after info window is opened
          setTimeout(() => {
            const button = document.getElementById(`view-plan-${plan.id}`)
            if (button) {
              button.addEventListener("click", () => {
                onPlanClick(plan)
                infoWindow.close()
              })
            }
          }, 10)
        })

        return marker
      })
      .filter(Boolean) as any[]

    setMarkers(newMarkers)

    // Fit map to markers if there are any
    if (newMarkers.length > 0 && window.google?.maps) {
      const bounds = new window.google.maps.LatLngBounds()
      newMarkers.forEach((marker) => {
        bounds.extend(marker.getPosition())
      })
      map.fitBounds(bounds)

      // Don't zoom in too far
      const listener = window.google.maps.event.addListener(map, "idle", () => {
        if (map.getZoom() > 16) map.setZoom(16)
        window.google.maps.event.removeListener(listener)
      })
    }

    // Clean up markers on unmount
    return () => {
      newMarkers.forEach((marker) => marker.setMap(null))
    }
  }, [map, infoWindow, plans, onPlanClick])

  // Handle search input changes
  useEffect(() => {
    if (!searchBox || !debouncedSearchInput || !window.google?.maps) return

    // Trigger search when input changes
    const input = document.getElementById("map-search-input") as HTMLInputElement
    if (input) {
      window.google.maps.event.trigger(searchBox, "places_changed")
    }
  }, [debouncedSearchInput, searchBox])

  // Show loading state while fetching API key
  if (isLoadingKey) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gray-100">
        <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
        <span className="ml-2 text-lg font-medium text-gray-700">Loading map resources...</span>
      </div>
    )
  }

  // Show error state
  if (mapError) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-gray-100">
        <MapOff className="h-16 w-16 text-purple-600 mb-4" />
        <h3 className="text-xl font-bold text-gray-800 mb-2">Map could not be loaded</h3>
        <p className="text-gray-600 text-center max-w-md px-4">{mapError}</p>
      </div>
    )
  }

  return (
    <div className="h-full w-full relative">
      {/* Search input */}
      <input
        id="map-search-input"
        type="text"
        placeholder="Search for a location..."
        className="absolute top-4 left-4 z-10 w-64 px-4 py-2 rounded-md border border-gray-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
      />

      {/* Map container */}
      {!mapLoaded ? (
        <div className="h-full w-full flex items-center justify-center bg-gray-100">
          <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
          <span className="ml-2 text-lg font-medium text-gray-700">Loading map...</span>
        </div>
      ) : (
        <div ref={mapRef} className="h-full w-full" />
      )}

      {/* Search results dropdown */}
      {searchResults.length > 0 && searchInput && (
        <div className="absolute top-16 left-4 z-10 w-64 bg-white rounded-md shadow-lg border border-gray-200 max-h-60 overflow-y-auto">
          {searchResults.map((place, index) => (
            <div
              key={place.place_id || index}
              className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
              onClick={() => {
                if (map && place.geometry?.location) {
                  map.setCenter(place.geometry.location)
                  map.setZoom(15)
                  setSearchResults([])
                }
              }}
            >
              <p className="text-sm font-medium">{place.name}</p>
              <p className="text-xs text-gray-600">{place.formatted_address}</p>
            </div>
          ))}
        </div>
      )}

      {/* Category legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-white rounded-md shadow-md p-3 border border-gray-200">
        <h4 className="text-sm font-medium mb-2">Categories</h4>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {Object.entries(categoryColors).map(([category, color]) => (
            <div key={category} className="flex items-center">
              <div className="w-3 h-3 rounded-full mr-1" style={{ backgroundColor: color }}></div>
              <span className="text-xs">{category}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const MapsErrorFallback = () => {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gray-100">
      <MapOff className="h-16 w-16 text-purple-600 mb-4" />
      <h3 className="text-xl font-bold text-gray-800 mb-2">Map could not be loaded</h3>
      <p className="text-gray-600 text-center max-w-md px-4">
        There was an error loading the map. Please try again later.
      </p>
    </div>
  )
}
