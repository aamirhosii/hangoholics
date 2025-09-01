"use client"

import { useState } from "react"
import type { Plan } from "@/lib/types"
import { MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"

interface FallbackMapProps {
  plans: Plan[]
  onPlanClick: (plan: Plan) => void
}

export function FallbackMap({ plans, onPlanClick }: FallbackMapProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // Filter plans by category if one is selected
  const filteredPlans = selectedCategory ? plans.filter((plan) => plan.category === selectedCategory) : plans

  // Get unique categories from plans
  const categories = Array.from(new Set(plans.map((plan) => plan.category)))

  return (
    <div className="h-full flex flex-col bg-gray-50 overflow-hidden">
      {/* Category filters */}
      <div className="p-4 bg-white border-b">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(null)}
            className={selectedCategory === null ? "bg-purple-600 hover:bg-purple-700" : ""}
          >
            All
          </Button>

          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(category)}
              className={selectedCategory === category ? "bg-purple-600 hover:bg-purple-700" : ""}
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Plans grid */}
      <div className="flex-1 overflow-auto p-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPlans.map((plan) => (
            <div
              key={plan.id}
              className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => onPlanClick(plan)}
            >
              <div className="p-4">
                <h3 className="font-bold text-lg text-gray-900">{plan.title}</h3>
                <p className="text-gray-600 mt-1 flex items-center">
                  <MapPin className="h-4 w-4 mr-1 text-purple-500" />
                  {plan.location}
                </p>
                <p className="text-gray-500 text-sm mt-2">
                  {new Date(plan.time).toLocaleDateString()} at{" "}
                  {new Date(plan.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                <div className="mt-3 flex items-center">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    {plan.category}
                  </span>
                  {plan.cost && (
                    <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {plan.cost === "Free" ? "Free" : `$${plan.cost}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
