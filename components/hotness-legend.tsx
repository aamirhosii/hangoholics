"use client"

import { useState } from "react"
import { Flame, Info } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"

export function HotnessLegend() {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1 border-orange-200 text-orange-700 hover:bg-orange-50">
          <Flame className="h-4 w-4 text-orange-500" />
          <span className="hidden sm:inline">Hotness Scale</span>
          <span className="sm:hidden">Scale</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="grid gap-4">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-500" />
            <h4 className="font-medium">How Hotness Works</h4>
          </div>
          <p className="text-sm text-gray-600">
            Plans are scored based on views, engagement, and participation. Higher scores indicate more popular plans.
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-gradient-to-r from-red-500 to-orange-500 text-white p-1 rounded-full">
                  <Flame className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">On Fire (20+)</span>
              </div>
              <span className="text-xs text-gray-500">Extremely popular</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-red-500 text-white p-1 rounded-full">
                  <Flame className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">Very Hot (15-20)</span>
              </div>
              <span className="text-xs text-gray-500">Highly active</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-orange-500 text-white p-1 rounded-full">
                  <Flame className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">Hot (10-15)</span>
              </div>
              <span className="text-xs text-gray-500">Very popular</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-orange-400 text-white p-1 rounded-full">
                  <Flame className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">Warm (5-10)</span>
              </div>
              <span className="text-xs text-gray-500">Gaining traction</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-orange-300 text-orange-800 p-1 rounded-full">
                  <Flame className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">Mild (1-5)</span>
              </div>
              <span className="text-xs text-gray-500">Some activity</span>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
