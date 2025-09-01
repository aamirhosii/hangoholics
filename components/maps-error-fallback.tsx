"use client"

import { Button } from "@/components/ui/button"
import { Map, AlertTriangle } from "lucide-react"
import Link from "next/link"

export default function MapsErrorFallback() {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white rounded-lg border border-gray-200 shadow-sm min-h-[400px]">
      <div className="flex items-center justify-center w-16 h-16 bg-amber-100 rounded-full mb-4">
        <Map className="h-8 w-8 text-amber-600" />
      </div>

      <h3 className="text-xl font-bold mb-2 text-gray-800">Map Loading Error</h3>

      <div className="flex items-center gap-2 mb-4 text-amber-600 bg-amber-50 px-3 py-2 rounded-md">
        <AlertTriangle className="h-4 w-4" />
        <p className="text-sm">We couldn't load the map component</p>
      </div>

      <p className="text-gray-600 text-center mb-6 max-w-md">
        There was an issue loading the map. This could be due to network connectivity or an issue with the map service.
      </p>

      <div className="flex gap-3">
        <Button onClick={() => window.location.reload()} className="bg-hero-purple hover:bg-hero-purple/90">
          Try Again
        </Button>

        <Link href="/explore">
          <Button variant="outline">Browse Plans Instead</Button>
        </Link>
      </div>
    </div>
  )
}
