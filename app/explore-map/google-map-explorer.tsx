"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { createClientSupabaseClient } from "@/lib/supabase-client"
import type { Plan } from "@/lib/types"
import PlanDetailDialog from "@/components/plan-detail-dialog"
import { Button } from "@/components/ui/button"
import { MapPin, Loader2, RefreshCw, List, Map } from "lucide-react"
import { useRouter } from "next/navigation"
import { useInterval } from "@/hooks/use-interval"
import { MapFallback } from "./map-fallback"

// Define the window interface to include the google object
declare global {
  interface Window {
    google: any
    initMap: () => void
  }
}

export function GoogleMapExplorer() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [mapLoading, setMapLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showListView, setShowListView] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [isLoadingKey, setIsLoadingKey] = useState(true)

  const mapRef = useRef<HTMLDivElement>(null)
  const googleMapRef = useRef<any>(null)
  const markersRef = useRef<any[]>([])
  const infoWindowRef = useRef<any>(null)
  const router = useRouter()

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
        setMapError("Failed to load Maps API key. Please try again or use list view.")
      } finally {
        setIsLoadingKey(false)
      }
    }

    fetchApiKey()
  }, [])

  // Fetch plans with location data
  const fetchPlans = async () => {
    try {
      setIsRefreshing(true)
      const supabase = createClientSupabaseClient()

      // Get plans with location data
      const { data, error } = await supabase
        .from("plans")
        .select("*")
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .eq("verify_status", true)
        .is("canceled_at", null)
        .order("created_at", { ascending: false })
        .limit(50)

      if (error) throw error

      setPlans(data as Plan[])
      setLastUpdated(new Date())
      setError(null)

      // If map is loaded, update markers
      if (googleMapRef.current) {
        updateMapMarkers(data as Plan[])
      }
    } catch (err) {
      console.error("Error fetching plans:", err)
      setError("Failed to load plans. Please try again.")
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  // Initialize the map
  const initializeMap = useCallback(() => {
    if (!mapRef.current || !window.google) return

    try {
      // Create a new Google Map
      const mapOptions = {
        center: { lat: 37.7749, lng: -122.4194 }, // Default to San Francisco
        zoom: 12,
        mapTypeId: window.google.maps.MapTypeId.ROADMAP,
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
          {
            featureType: "transit",
            elementType: "labels",
            stylers: [{ visibility: "off" }],
          },
        ],
      }

      googleMapRef.current = new window.google.maps.Map(mapRef.current, mapOptions)
      infoWindowRef.current = new window.google.maps.InfoWindow()

      // Try to get user's location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            }

            // Center map on user's location
            googleMapRef.current.setCenter(userLocation)

            // Add marker for user's location
            new window.google.maps.Marker({
              position: userLocation,
              map: googleMapRef.current,
              icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: "#CDB4DB",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2,
              },
              title: "Your Location",
            })
          },
          () => {
            // Geolocation permission denied or error
            console.log("Geolocation not available")
          },
        )
      }

      // Add markers for plans
      if (plans.length > 0) {
        updateMapMarkers(plans)
      }

      setMapLoading(false)
    } catch (err) {
      console.error("Error initializing map:", err)
      setMapError("Failed to load the map. Please try again or use list view.")
      setMapLoading(false)
    }
  }, [plans])

  // Update map markers when plans change
  const updateMapMarkers = (plansData: Plan[]) => {
    if (!googleMapRef.current || !window.google) return

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.setMap(null))
    markersRef.current = []

    // Add new markers
    plansData.forEach((plan) => {
      if (!plan.latitude || !plan.longitude) return

      const position = {
        lat: Number.parseFloat(plan.latitude.toString()),
        lng: Number.parseFloat(plan.longitude.toString()),
      }

      // Skip if position is invalid
      if (isNaN(position.lat) || isNaN(position.lng)) return

      const categoryColor = getCategoryColor(plan.category)

      const marker = new window.google.maps.Marker({
        position,
        map: googleMapRef.current,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: categoryColor,
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
        title: plan.title,
      })

      // Add click listener to marker
      marker.addListener("click", () => {
        // Close any open info windows
        infoWindowRef.current.close()

        // Create info window content
        const content = `
          <div class="p-2">
            <h3 class="font-bold text-sm">${plan.title}</h3>
            <p class="text-xs text-gray-600">${plan.location}</p>
            <p class="text-xs text-gray-500 mt-1">
              ${new Date(plan.time).toLocaleDateString()} at 
              ${new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
            <button id="view-details-${plan.id}" class="mt-2 text-xs text-pink-600 font-medium">
              View Details
            </button>
          </div>
        `

        // Set info window content and open it
        infoWindowRef.current.setContent(content)
        infoWindowRef.current.open(googleMapRef.current, marker)

        // Add event listener to the "View Details" button
        setTimeout(() => {
          const button = document.getElementById(`view-details-${plan.id}`)
          if (button) {
            button.addEventListener("click", () => {
              setSelectedPlan(plan)
              infoWindowRef.current.close()
            })
          }
        }, 10)
      })

      markersRef.current.push(marker)
    })
  }

  // Get category color for markers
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

  // Load Google Maps script
  useEffect(() => {
    // Don't proceed if we're still loading the API key or if there was an error
    if (isLoadingKey || !apiKey) return

    // Define the callback function for the Google Maps script
    window.initMap = () => {
      initializeMap()
    }

    // If Google Maps is already loaded, initialize the map
    if (window.google && window.google.maps) {
      initializeMap()
      return
    }

    // Load the Google Maps script
    const script = document.createElement("script")
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initMap`
    script.async = true
    script.defer = true

    script.onerror = () => {
      setMapError("Failed to load Google Maps. Please try again or use list view.")
      setMapLoading(false)
    }

    document.head.appendChild(script)

    // Clean up
    return () => {
      if (markersRef.current) {
        markersRef.current.forEach((marker) => marker.setMap(null))
      }
    }
  }, [apiKey, isLoadingKey, initializeMap])

  // Initial data fetch
  useEffect(() => {
    fetchPlans()
  }, [])

  // Set up auto-refresh every 60 seconds
  useInterval(() => {
    fetchPlans()
  }, 60000)

  // Handle manual refresh
  const handleRefresh = () => {
    fetchPlans()
  }

  // Toggle between map and list view
  const toggleView = () => {
    setShowListView(!showListView)
  }

  // Center map on user's location
  const centerOnUserLocation = () => {
    if (!googleMapRef.current || !navigator.geolocation) return

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }

        googleMapRef.current.setCenter(userLocation)
        googleMapRef.current.setZoom(14)
      },
      () => {
        console.log("Geolocation not available")
      },
    )
  }

  // If in list view mode, show the fallback component
  if (showListView) {
    return (
      <MapFallback
        plans={plans}
        loading={loading}
        error={error}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
        onRefresh={handleRefresh}
        onPlanClick={(plan) => setSelectedPlan(plan)}
        onToggleView={toggleView}
        selectedPlan={selectedPlan}
        onCloseDialog={() => setSelectedPlan(null)}
      />
    )
  }

  // Show loading state while fetching API key
  if (isLoadingKey) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-pink-600 mr-2" />
        <span className="text-lg font-medium text-gray-700">Loading map resources...</span>
      </div>
    )
  }

  return (
    <>
      {/* Map Container */}
      <div className="absolute inset-0 z-0 bg-gray-100">
        {loading || mapLoading ? (
          <div className="h-full w-full flex items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-pink-600" />
            <span className="ml-2 text-lg font-medium text-gray-700">Loading map...</span>
          </div>
        ) : mapError ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-4">
            <Map className="h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Map could not be loaded</h3>
            <p className="text-gray-600 mb-6 text-center">{mapError}</p>
            <Button onClick={toggleView} variant="default" className="bg-pink-600 hover:bg-pink-700 text-white">
              <List className="h-4 w-4 mr-2" />
              Switch to List View
            </Button>
          </div>
        ) : (
          <div ref={mapRef} className="h-full w-full" />
        )}
      </div>

      {/* Map Controls */}
      {!mapError && !mapLoading && !loading && (
        <>
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
            <Button
              onClick={handleRefresh}
              variant="default"
              size="sm"
              className="bg-pink-600 hover:bg-pink-700 text-white shadow-lg"
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>

            <Button
              onClick={toggleView}
              variant="outline"
              size="sm"
              className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg"
            >
              <List className="h-4 w-4 mr-2" />
              List View
            </Button>

            <Button
              onClick={() => router.push("/feed")}
              variant="outline"
              size="sm"
              className="bg-white hover:bg-gray-100 text-gray-800 shadow-lg"
            >
              Back to Feed
            </Button>
          </div>

          {/* Location Button */}
          <div className="absolute bottom-4 right-4 z-10">
            <Button
              onClick={centerOnUserLocation}
              variant="default"
              size="icon"
              className="bg-pink-600 hover:bg-pink-700 text-white h-12 w-12 rounded-full shadow-lg"
            >
              <MapPin className="h-6 w-6" />
            </Button>
          </div>

          {/* Status Bar */}
          <div className="absolute bottom-4 left-4 z-10 bg-white/90 px-4 py-2 rounded-lg shadow-lg text-sm">
            <p className="text-gray-700">
              {plans.length} plans available • Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          </div>
        </>
      )}

      {/* Plan Detail Dialog */}
      {selectedPlan && (
        <PlanDetailDialog plan={selectedPlan} isOpen={!!selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}
    </>
  )
}
