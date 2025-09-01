"use client"

import { useState } from "react"
import { Loader, MapPin } from "lucide-react"
import React from "react"

interface MapDisplayProps {
  latitude: number
  longitude: number
  address?: string
  className?: string
}

export const MapDisplay = React.memo(function MapDisplay({
  latitude,
  longitude,
  address,
  className = "",
}: MapDisplayProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  // Create a simple OpenStreetMap URL with a more visible marker
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.005}%2C${latitude - 0.005}%2C${
    longitude + 0.005
  }%2C${latitude + 0.005}&amp;layer=mapnik&amp;marker=${latitude}%2C${longitude}`

  // Create a link to the full map
  const fullMapUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}`

  return (
    <div className={`relative h-full w-full overflow-hidden rounded-lg border border-gray-200 ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
          <Loader className="h-6 w-6 animate-spin text-green-700" />
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
          <div className="text-center p-4">
            <p className="text-red-500 font-medium">Unable to load map</p>
            <p className="text-sm text-gray-500 mt-1">{address}</p>
            <a
              href={fullMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 text-sm hover:underline mt-2 inline-block"
            >
              View on OpenStreetMap
            </a>
          </div>
        </div>
      )}

      <iframe
        src={mapUrl}
        width="100%"
        height="100%"
        frameBorder="0"
        style={{ border: 0 }}
        allowFullScreen
        aria-hidden="false"
        tabIndex={0}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false)
          setError(true)
        }}
        title="Location Map"
        className="bg-gray-50 pointer-events-none"
      />

      {/* Custom marker overlay */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
        <div className="flex flex-col items-center">
          <div className="h-10 w-10 rounded-full bg-green-700/90 border-2 border-white shadow-lg flex items-center justify-center text-white">
            <MapPin className="h-6 w-6" />
          </div>
          <div className="mt-1 px-2 py-1 bg-white/90 rounded-md shadow-sm text-xs font-medium text-green-800 max-w-[150px] text-center">
            {address ? <span className="line-clamp-1">{address}</span> : <span>Meeting Point</span>}
          </div>
        </div>
      </div>

      <div className="absolute bottom-2 right-2 bg-white/90 px-2 py-1 text-xs rounded-md shadow-sm">
        <a
          href={fullMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-green-700 hover:underline flex items-center"
        >
          <span>View full map</span>
        </a>
      </div>
    </div>
  )
})
