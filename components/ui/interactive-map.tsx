"use client"

import { useEffect, useRef, useState } from "react"
import type { Plan } from "@/lib/types"
import { Loader2, MapPinOffIcon as MapOff } from "lucide-react"

interface InteractiveMapProps {
  plans: Plan[]
  center: { lat: number; lng: number }
  userLocation: { lat: number; lng: number } | null
  onPlanClick: (plan: Plan) => void
  onError?: (errorMessage: string) => void
  getCategoryStyle?: (category: string) => { color: string; emoji: string }
  normalizeCategory?: (category: string | null) => string
}

export function InteractiveMap({
  plans,
  center,
  userLocation,
  onPlanClick,
  onError,
  getCategoryStyle,
  normalizeCategory,
}: InteractiveMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [mapLoadError, setMapLoadError] = useState<string | null>(null)
  const [mapInstance, setMapInstance] = useState<any>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [isLoadingKey, setIsLoadingKey] = useState(true)
  const [planMarkers, setPlanMarkers] = useState<{ [id: string]: { plan: Plan; position: { x: number; y: number } } }>(
    {},
  )
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null)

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
        const error = "Failed to load Maps API key"
        setMapLoadError(error)
        if (onError) onError(error)
      } finally {
        setIsLoadingKey(false)
      }
    }

    fetchApiKey()
  }, [onError])

  // Load Google Maps script with error handling
  useEffect(() => {
    // Don't proceed if we're still loading the API key or if there was an error
    if (isLoadingKey || mapLoadError || !apiKey) return

    // Check if Google Maps script is already loaded
    if (window.google && window.google.maps) {
      initializeMap()
      return
    }

    const script = document.createElement("script")
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`
    script.async = true
    script.defer = true

    script.onload = initializeMap

    script.onerror = () => {
      const error = "Failed to load Google Maps API"
      setMapLoadError(error)
      if (onError) onError(error)
    }

    document.head.appendChild(script)

    // Set a timeout to detect if the API fails to load
    const timeoutId = setTimeout(() => {
      if (!window.google || !window.google.maps) {
        const error = "Google Maps API failed to load (timeout)"
        setMapLoadError(error)
        if (onError) onError(error)
      }
    }, 10000)

    return () => {
      clearTimeout(timeoutId)
    }
  }, [apiKey, isLoadingKey, mapLoadError, onError])

  // Initialize map with error handling and enhanced styling
  const initializeMap = () => {
    if (!mapRef.current || !window.google || !window.google.maps) {
      const error = "Failed to initialize map"
      setMapLoadError(error)
      if (onError) onError(error)
      return
    }

    try {
      // Sexy, modern map styling
      const mapStyles = [
        {
          elementType: "geometry",
          stylers: [
            {
              color: "#f5f5f5",
            },
          ],
        },
        {
          elementType: "labels.icon",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#616161",
            },
          ],
        },
        {
          elementType: "labels.text.stroke",
          stylers: [
            {
              color: "#f5f5f5",
            },
          ],
        },
        {
          featureType: "administrative",
          elementType: "geometry",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "administrative.land_parcel",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#bdbdbd",
            },
          ],
        },
        {
          featureType: "administrative.neighborhood",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "poi",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "poi",
          elementType: "geometry",
          stylers: [
            {
              color: "#eeeeee",
            },
          ],
        },
        {
          featureType: "poi",
          elementType: "labels.text",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "poi",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#757575",
            },
          ],
        },
        {
          featureType: "poi.park",
          elementType: "geometry",
          stylers: [
            {
              color: "#e5e5e5",
            },
          ],
        },
        {
          featureType: "poi.park",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#9e9e9e",
            },
          ],
        },
        {
          featureType: "road",
          elementType: "geometry",
          stylers: [
            {
              color: "#ffffff",
            },
          ],
        },
        {
          featureType: "road",
          elementType: "labels",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "road",
          elementType: "labels.icon",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "road.arterial",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#757575",
            },
          ],
        },
        {
          featureType: "road.highway",
          elementType: "geometry",
          stylers: [
            {
              color: "#dadada",
            },
          ],
        },
        {
          featureType: "road.highway",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#616161",
            },
          ],
        },
        {
          featureType: "road.local",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#9e9e9e",
            },
          ],
        },
        {
          featureType: "transit",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "transit.line",
          elementType: "geometry",
          stylers: [
            {
              color: "#e5e5e5",
            },
          ],
        },
        {
          featureType: "transit.station",
          elementType: "geometry",
          stylers: [
            {
              color: "#eeeeee",
            },
          ],
        },
        {
          featureType: "water",
          elementType: "geometry",
          stylers: [
            {
              color: "#cfd8dc",
            },
          ],
        },
        {
          featureType: "water",
          elementType: "labels.text",
          stylers: [
            {
              visibility: "off",
            },
          ],
        },
        {
          featureType: "water",
          elementType: "labels.text.fill",
          stylers: [
            {
              color: "#9e9e9e",
            },
          ],
        },
      ]

      const mapOptions = {
        center: { lat: center.lat, lng: center.lng },
        zoom: 12,
        styles: mapStyles,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: true,
        zoomControlOptions: {
          position: window.google.maps.ControlPosition.RIGHT_BOTTOM,
        },
        gestureHandling: "greedy", // Makes the map easier to use on mobile
        clickableIcons: false, // Prevents clicks on Google's POI icons
        backgroundColor: "#f8fafc", // Light background color
        disableDefaultUI: false,
        scaleControl: true,
        rotateControl: false,
        scrollwheel: true,
        disableDoubleClickZoom: false,
        tilt: 45, // Add a slight tilt for a more modern look
      }

      const map = new window.google.maps.Map(mapRef.current, mapOptions)

      // Add a subtle shadow effect to the map container
      if (mapRef.current) {
        mapRef.current.style.boxShadow = "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)"
        mapRef.current.style.borderRadius = "16px"
      }

      setMapInstance(map)

      // Add user location marker if available with enhanced styling
      if (userLocation) {
        // Create a pulsing dot effect for user location
        const userMarker = new window.google.maps.Marker({
          position: { lat: userLocation.lat, lng: userLocation.lng },
          map: map,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: "#8B5CF6",
            fillOpacity: 0.7,
            strokeColor: "#FFFFFF",
            strokeWeight: 2,
            scale: 10,
          },
          title: "Your Location",
          zIndex: 1000,
        })

        // Add a pulsing circle around user location
        const userCircle = new window.google.maps.Circle({
          strokeColor: "#8B5CF6",
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: "#8B5CF6",
          fillOpacity: 0.2,
          map: map,
          center: { lat: userLocation.lat, lng: userLocation.lng },
          radius: 300, // 300 meters radius
          zIndex: 999,
        })

        // Add animation for the user location circle
        let animationRadius = 300
        const animateCircle = () => {
          animationRadius = animationRadius === 300 ? 350 : 300
          userCircle.setRadius(animationRadius)
          setTimeout(animateCircle, 1000)
        }
        animateCircle()
      }

      // Add event listeners to update marker positions
      map.addListener("idle", updateMarkerPositions)
      map.addListener("zoom_changed", updateMarkerPositions)
      map.addListener("center_changed", updateMarkerPositions)
      map.addListener("bounds_changed", updateMarkerPositions)

      setMapLoaded(true)
    } catch (err) {
      console.error("Error initializing map:", err)
      const error = "Failed to initialize Google Maps"
      setMapLoadError(error)
      if (onError) onError(error)
    }
  }

  // Update map center when it changes
  useEffect(() => {
    if (mapInstance && center) {
      mapInstance.setCenter(center)
    }
  }, [center, mapInstance])

  // Function to update marker positions based on map state
  const updateMarkerPositions = () => {
    if (!mapInstance || !plans.length) return

    const newMarkers: { [id: string]: { plan: Plan; position: { x: number; y: number } } } = {}

    plans.forEach((plan) => {
      if (!plan.latitude || !plan.longitude) return

      const latLng = new window.google.maps.LatLng(Number(plan.latitude), Number(plan.longitude))
      const projection = mapInstance.getProjection()

      if (projection) {
        const point = projection.fromLatLngToPoint(latLng)
        const scale = Math.pow(2, mapInstance.getZoom())
        const worldPoint = new window.google.maps.Point(point.x * scale, point.y * scale)

        const mapDiv = mapInstance.getDiv()
        const mapRect = mapDiv.getBoundingClientRect()

        const pixelOffset = new window.google.maps.Point(
          mapRect.left + window.pageXOffset,
          mapRect.top + window.pageYOffset,
        )

        const pixelPosition = new window.google.maps.Point(worldPoint.x - pixelOffset.x, worldPoint.y - pixelOffset.y)

        newMarkers[plan.id] = {
          plan,
          position: {
            x: pixelPosition.x,
            y: pixelPosition.y,
          },
        }
      }
    })

    setPlanMarkers(newMarkers)
  }

  // Handle marker click
  const handleMarkerClick = (plan: Plan) => {
    setActiveMarkerId(plan.id)
    onPlanClick(plan)
  }

  // Handle marker hover
  const handleMarkerHover = (planId: string) => {
    setActiveMarkerId(planId)
  }

  // Handle marker leave
  const handleMarkerLeave = () => {
    setActiveMarkerId(null)
  }

  // Render loading state while fetching API key
  if (isLoadingKey) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 rounded-2xl">
        <div className="relative">
          <Loader2 className="h-16 w-16 text-purple-600 animate-spin mb-4" />
          <div className="absolute inset-0 h-16 w-16 rounded-full bg-purple-600 opacity-20 animate-ping"></div>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Loading map resources...</h3>
        <p className="text-gray-500 text-center max-w-xs">Preparing your interactive map experience</p>
      </div>
    )
  }

  // Render error state
  if (mapLoadError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 rounded-2xl">
        <MapOff className="h-16 w-16 text-purple-600 mb-4" />
        <h3 className="text-xl font-bold text-gray-800 mb-2">Map could not be loaded</h3>
        <p className="text-gray-600 text-center max-w-md px-4">
          There was a problem loading the map. This might be due to network issues or API key configuration.
        </p>
      </div>
    )
  }

  return (
    <div className="w-full h-full relative">
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10 rounded-2xl">
          <div className="relative">
            <Loader2 className="h-10 w-10 text-purple-600 animate-spin" />
            <div className="absolute inset-0 h-10 w-10 rounded-full bg-purple-600 opacity-20 animate-ping"></div>
          </div>
        </div>
      )}

      {/* Map container */}
      <div
        ref={mapRef}
        className="w-full h-full rounded-2xl overflow-hidden shadow-xl"
        style={{
          zIndex: 1,
          position: "relative",
        }}
      />

      {/* Custom markers overlay */}
      <div ref={overlayRef} className="absolute inset-0 pointer-events-none" style={{ zIndex: 1000 }}>
        {Object.values(planMarkers).map(({ plan, position }) => {
          const category = normalizeCategoryFn(plan.category)
          const style = getCategoryStyleFn(category)
          const isActive = activeMarkerId === plan.id

          return (
            <div
              key={plan.id}
              className={`absolute transform -translate-x-1/2 -translate-y-full cursor-pointer pointer-events-auto transition-all duration-300 ${isActive ? "z-[1001]" : "z-[1000]"}`}
              style={{
                left: `${position.x}px`,
                top: `${position.y}px`,
              }}
              onClick={() => handleMarkerClick(plan)}
              onMouseEnter={() => handleMarkerHover(plan.id)}
              onMouseLeave={handleMarkerLeave}
            >
              <div
                className={`marker-pin flex items-center justify-center transition-all duration-300 ${isActive ? "scale-125" : ""}`}
                style={{
                  backgroundColor: style.color,
                  boxShadow: isActive
                    ? `0 0 0 4px rgba(255,255,255,0.7), 0 8px 16px rgba(0,0,0,0.2)`
                    : `0 0 0 2px rgba(255,255,255,0.5), 0 4px 6px rgba(0,0,0,0.1)`,
                }}
              >
                <span className="text-white text-xs">{style.emoji}</span>
              </div>
              <div className="marker-shadow"></div>

              {/* Tooltip that appears on hover */}
              {isActive && (
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full bg-white rounded-lg shadow-lg p-2 min-w-[120px] z-[1002] pointer-events-none">
                  <div className="text-xs font-semibold text-gray-800 truncate">{plan.title}</div>
                  <div className="text-xs text-gray-500 flex items-center mt-1">
                    <span className="mr-1">{style.emoji}</span>
                    <span className="truncate">{category}</span>
                  </div>
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-white"></div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <style jsx>{`
        .marker-pin {
          width: 36px;
          height: 36px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          margin: 0;
          background-image: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.1) 100%);
        }
        
        .marker-pin span {
          transform: rotate(45deg);
          display: block;
          font-size: 16px;
        }
        
        .marker-shadow {
          width: 20px;
          height: 5px;
          background: rgba(0,0,0,0.2);
          border-radius: 50%;
          margin: -5px auto 0;
          filter: blur(2px);
          transform: translateZ(0);
        }

        @keyframes pulse {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.1);
            opacity: 0.8;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .pulse {
          animation: pulse 2s infinite;
        }
      `}</style>
    </div>
  )
}
